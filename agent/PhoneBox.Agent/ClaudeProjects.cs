using System.Collections.Concurrent;
using System.Text.Json;

namespace PhoneBox.Agent;

/// <summary>One folder Claude Code has been used in on this computer.</summary>
/// <param name="Name">The folder's own name (the last part of its path), as the AI sessions widget shows a session's project.</param>
/// <param name="Sessions">How many conversations Claude Code keeps for it.</param>
/// <param name="LastActive">When one of them was last written (Unix ms).</param>
public sealed record ClaudeProject(string Name, int Sessions, long LastActive);

/// <summary>
/// Panel Box: every project Claude Code has been used in on this computer, for the AI sessions widget's "All Claude Code
/// projects" view. Read from ~/.claude/projects/&lt;folder&gt;/&lt;session&gt;.jsonl: the number of transcripts, the newest
/// one's write time and the "cwd" in its first records (the folder name in ~/.claude/projects is lossy: spaces, dots,
/// underscores and separators all become "-"). Only the folder's name leaves this class, never a path or a message,
/// and nothing goes past this computer except to the paired phone. The Claude desktop app's scratch workspaces are left out.
/// </summary>
public static class ClaudeProjects
{
    private static readonly string Home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
    // the cwd of a transcript, keyed by its path and write time: a transcript is read again only when it changes
    private static readonly ConcurrentDictionary<string, (DateTime LastWrite, string? Cwd)> CwdCache = new(StringComparer.OrdinalIgnoreCase);
    private static readonly Lock Gate = new();
    private static (long At, IReadOnlyList<ClaudeProject> List) _last = (0, []);
    private const int MaxLines = 400;
    private const long CacheMs = 30_000;

    /// <summary>The projects, newest first, read at most every 30 seconds.</summary>
    public static IReadOnlyList<ClaudeProject> Snapshot()
    {
        var now = Environment.TickCount64;
        lock (Gate)
        {
            if (_last.At != 0 && now - _last.At < CacheMs) return _last.List;
            IReadOnlyList<ClaudeProject> list;
            try { list = Read(Path.Combine(Home, ".claude")); } catch { list = _last.List; }
            _last = (now, list);
            return list;
        }
    }

    /// <summary>The projects under <paramref name="claudeDir"/>/projects, newest first; folders with the same cwd count as one.</summary>
    internal static IReadOnlyList<ClaudeProject> Read(string claudeDir)
    {
        var root = Path.Combine(claudeDir, "projects");
        if (!Directory.Exists(root)) return [];
        var byCwd = new Dictionary<string, (string Name, int Sessions, DateTime Last)>(StringComparer.OrdinalIgnoreCase);
        foreach (var folder in Directory.EnumerateDirectories(root))
        {
            FileInfo[] files;
            try { files = new DirectoryInfo(folder).GetFiles("*.jsonl"); } catch { continue; }
            if (files.Length == 0) continue;
            var newest = files.MaxBy(f => f.LastWriteTimeUtc)!;
            // the newest transcript first, then the others, until one names its folder
            var cwd = files.OrderByDescending(f => f.LastWriteTimeUtc).Select(CwdOf).FirstOrDefault(c => !string.IsNullOrWhiteSpace(c));
            if (cwd is null || IsScratch(cwd)) continue;
            var key = cwd.Replace('\\', '/').TrimEnd('/');
            // the last part of the path, split on both separators: a Windows cwd read on Linux (WSL, tests) still has a name
            var name = key[(key.LastIndexOf('/') + 1)..];
            if (string.IsNullOrWhiteSpace(name)) name = key;
            byCwd[key] = byCwd.TryGetValue(key, out var had)
                ? (had.Name, had.Sessions + files.Length, had.Last > newest.LastWriteTimeUtc ? had.Last : newest.LastWriteTimeUtc)
                : (name, files.Length, newest.LastWriteTimeUtc);
        }
        return byCwd.Values
            .OrderByDescending(p => p.Last)
            .Select(p => new ClaudeProject(p.Name, p.Sessions, new DateTimeOffset(p.Last, TimeSpan.Zero).ToUnixTimeMilliseconds()))
            .ToList();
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
