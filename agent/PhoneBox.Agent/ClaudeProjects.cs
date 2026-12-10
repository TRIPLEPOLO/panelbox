using System.Collections.Concurrent;
using System.Text.Json;

namespace PhoneBox.Agent;

/// <summary>One folder Claude Code or Codex has been used in on this computer.</summary>
/// <param name="Name">The folder's own name (the last part of its path), as the AI sessions widget shows a session's project.</param>
/// <param name="Sessions">How many conversations Claude Code keeps for it.</param>
/// <param name="LastActive">When one of them (of either tool) was last written (Unix ms).</param>
/// <param name="Codex">How many Codex sessions it has.</param>
public sealed record ClaudeProject(string Name, int Sessions, long LastActive, int Codex = 0);

/// <summary>
/// Panel Box: every project Claude Code has been used in on this computer, for the AI sessions widget's "All Claude Code
/// projects" view, and every project Codex has been used in. Claude Code's are read from ~/.claude/projects/&lt;folder&gt;/&lt;session&gt;.jsonl: the number of transcripts, the newest
/// one's write time and the "cwd" in its first records (the folder name in ~/.claude/projects is lossy: spaces, dots,
/// underscores and separators all become "-"). Only the folder's name leaves this class, never a path or a message,
/// and nothing goes past this computer except to the paired phone. The Claude desktop app's scratch workspaces are left out.
/// Codex's are read from the "cwd" at the start of each rollout file under CODEX_HOME (or ~/.codex)/sessions and
/// archived_sessions; its internal approval reviews are left out. Projects are matched across the two by folder.
/// </summary>
public static class ClaudeProjects
{
    private static readonly string Home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
    // the cwd of a transcript, keyed by its path and write time: a transcript is read again only when it changes
    private static readonly ConcurrentDictionary<string, (DateTime LastWrite, string? Cwd)> CwdCache = new(StringComparer.OrdinalIgnoreCase);
    private static readonly Lock Gate = new();
    private static (long At, IReadOnlyList<ClaudeProject> List) _last = (0, []);
    private const int MaxLines = 400;
    // the start of a Codex rollout: its first record names the folder early on, before the long instructions
    private const int CodexHeadBytes = 64 * 1024;
    // a rollout's folder, keyed by its path and write time; "" for none, null for an internal review
    private static readonly ConcurrentDictionary<string, (DateTime LastWrite, string? Cwd)> CodexCache = new(StringComparer.OrdinalIgnoreCase);

    private static string CodexDir =>
        Environment.GetEnvironmentVariable("CODEX_HOME") is { Length: > 0 } codexHome ? codexHome : Path.Combine(Home, ".codex");
    private const long CacheMs = 30_000;

    /// <summary>The projects, newest first, read at most every 30 seconds.</summary>
    public static IReadOnlyList<ClaudeProject> Snapshot()
    {
        var now = Environment.TickCount64;
        lock (Gate)
        {
            if (_last.At != 0 && now - _last.At < CacheMs) return _last.List;
            IReadOnlyList<ClaudeProject> list;
            try { list = Read(Path.Combine(Home, ".claude"), CodexDir); } catch { list = _last.List; }
            _last = (now, list);
            return list;
        }
    }

    /// <summary>
    /// The projects under <paramref name="claudeDir"/>/projects and, when given, <paramref name="codexDir"/>'s sessions, newest
    /// first; folders with the same cwd count as one.
    /// </summary>
    internal static IReadOnlyList<ClaudeProject> Read(string claudeDir, string? codexDir = null)
    {
        var root = Path.Combine(claudeDir, "projects");
        var byCwd = new Dictionary<string, (string Name, int Sessions, DateTime Last, int Codex)>(StringComparer.OrdinalIgnoreCase);
        void Add(string cwd, int claude, int codex, DateTime last)
        {
            var key = cwd.Replace('\\', '/').TrimEnd('/');
            // the last part of the path, split on both separators: a Windows cwd read on Linux (WSL, tests) still has a name
            var name = key[(key.LastIndexOf('/') + 1)..];
            if (string.IsNullOrWhiteSpace(name)) name = key;
            byCwd[key] = byCwd.TryGetValue(key, out var had)
                ? (had.Name, had.Sessions + claude, had.Last > last ? had.Last : last, had.Codex + codex)
                : (name, claude, last, codex);
        }
        foreach (var folder in Directory.Exists(root) ? Directory.EnumerateDirectories(root) : Enumerable.Empty<string>())
        {
            FileInfo[] files;
            try { files = new DirectoryInfo(folder).GetFiles("*.jsonl"); } catch { continue; }
            if (files.Length == 0) continue;
            var newest = files.MaxBy(f => f.LastWriteTimeUtc)!;
            // the newest transcript first, then the others, until one names its folder
            var cwd = files.OrderByDescending(f => f.LastWriteTimeUtc).Select(CwdOf).FirstOrDefault(c => !string.IsNullOrWhiteSpace(c));
            if (cwd is null || IsScratch(cwd)) continue;
            Add(cwd, files.Length, 0, newest.LastWriteTimeUtc);
        }
        if (codexDir is not null)
            foreach (var sub in new[] { "sessions", "archived_sessions" })
            {
                var dir = Path.Combine(codexDir, sub);
                if (!Directory.Exists(dir)) continue;
                IEnumerable<FileInfo> rollouts;
                try { rollouts = new DirectoryInfo(dir).EnumerateFiles("rollout-*.jsonl", SearchOption.AllDirectories).ToList(); }
                catch (IOException) { continue; }
                catch (UnauthorizedAccessException) { continue; }
                foreach (var f in rollouts)
                    if (CodexCwdOf(f) is { Length: > 0 } cwd && !IsScratch(cwd)) Add(cwd, 0, 1, f.LastWriteTimeUtc);
            }
        return byCwd.Values
            .OrderByDescending(p => p.Last)
            .Select(p => new ClaudeProject(p.Name, p.Sessions, new DateTimeOffset(p.Last, TimeSpan.Zero).ToUnixTimeMilliseconds(), p.Codex))
            .ToList();
    }

    /// <summary>
    /// The "cwd" in a Codex rollout's first record, from its first 64 KB only; null for Codex's own approval reviews
    /// (not a project anyone opened) and for a rollout that names no folder there.
    /// </summary>
    private static string? CodexCwdOf(FileInfo file)
    {
        if (CodexCache.TryGetValue(file.FullName, out var hit) && hit.LastWrite == file.LastWriteTimeUtc) return hit.Cwd;
        string? cwd = null;
        try
        {
            var buf = new byte[(int)Math.Min(CodexHeadBytes, file.Length)];
            using (var stream = new FileStream(file.FullName, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
                buf = buf[..stream.ReadAtLeast(buf, buf.Length, throwOnEndOfStream: false)];
            var nl = Array.IndexOf(buf, (byte)'\n');
            cwd = CodexCwd(nl < 0 ? buf : buf[..nl]);
        }
        catch (IOException) { return null; }
        catch (UnauthorizedAccessException) { return null; }
        CodexCache[file.FullName] = (file.LastWriteTimeUtc, cwd);
        return cwd;
    }

    /// <summary>The first record's payload.cwd, read token by token so a record cut off after it still gives it.</summary>
    internal static string? CodexCwd(ReadOnlySpan<byte> head)
    {
        if (head.StartsWith("\uFEFF"u8)) head = head[3..];
        var reader = new Utf8JsonReader(head, isFinalBlock: false, state: default);
        string? cwd = null;
        var inPayload = false;
        try
        {
            while (reader.Read())
            {
                if (reader.TokenType == JsonTokenType.StartObject && reader.CurrentDepth == 1) continue;
                if (reader.TokenType != JsonTokenType.PropertyName) continue;
                if (reader.CurrentDepth == 1) { inPayload = reader.ValueTextEquals("payload"u8); continue; }
                if (!inPayload || reader.CurrentDepth > 2) continue;
                if (reader.ValueTextEquals("thread_source"u8))
                {
                    if (!reader.Read()) break;
                    if (reader.TokenType == JsonTokenType.String && reader.ValueTextEquals("guardian_review"u8)) return null;
                }
                else if (reader.ValueTextEquals("source"u8))
                {
                    if (!reader.Read()) break;
                    // a subagent source ({"subagent":{"other":"guardian"}}) is an approval review too
                    if (reader.TokenType == JsonTokenType.StartObject && IsGuardian(ref reader)) return null;
                }
                else if (reader.ValueTextEquals("cwd"u8))
                {
                    if (!reader.Read()) break;
                    if (reader.TokenType == JsonTokenType.String) cwd = reader.GetString();
                }
            }
        }
        catch (JsonException) { /* the record is cut off or not JSON: what was read so far stands */ }
        return string.IsNullOrWhiteSpace(cwd) ? null : cwd;
    }

    /// <summary>Reads past a "source" object, true when it is Codex's guardian (approval review) subagent.</summary>
    private static bool IsGuardian(ref Utf8JsonReader reader)
    {
        var depth = reader.CurrentDepth;
        var guardian = false;
        while (reader.Read() && reader.CurrentDepth > depth)
            if (reader.TokenType == JsonTokenType.String && reader.ValueTextEquals("guardian"u8)) guardian = true;
        return guardian;
    }

    /// <summary>The Claude desktop app's throwaway workspaces (…/Claude/scratch-workspaces/…): not projects anyone keeps.</summary>
    internal static bool IsScratch(string cwd) =>
        (cwd.Replace('\\', '/').TrimEnd('/') + "/").Contains("/scratch-workspaces/", StringComparison.OrdinalIgnoreCase);

    /// <summary>The "cwd" of the first record that has one, within the first lines of a transcript.</summary>
    private static string? CwdOf(FileInfo file)
    {
        if (CwdCache.TryGetValue(file.FullName, out var hit) && hit.LastWrite == file.LastWriteTimeUtc) return hit.Cwd;
        string? cwd = null;
        try
        {
            using var stream = new FileStream(file.FullName, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            using var reader = new StreamReader(stream);
            for (var i = 0; i < MaxLines && reader.ReadLine() is { } line; i++)
            {
                if (!line.Contains("\"cwd\"", StringComparison.Ordinal)) continue;
                try
                {
                    using var doc = JsonDocument.Parse(line);
                    if (doc.RootElement.ValueKind == JsonValueKind.Object && doc.RootElement.TryGetProperty("cwd", out var c)
                        && c.ValueKind == JsonValueKind.String && c.GetString() is { Length: > 0 } s) { cwd = s; break; }
                }
                catch (JsonException) { /* a record being written: try the next one */ }
            }
        }
        catch (IOException) { return null; }
        catch (UnauthorizedAccessException) { return null; }
        CwdCache[file.FullName] = (file.LastWriteTimeUtc, cwd);
        return cwd;
    }
}
