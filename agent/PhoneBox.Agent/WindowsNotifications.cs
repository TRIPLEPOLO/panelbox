using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using System.Xml.Linq;

namespace PhoneBox.Agent;

/// <summary>
/// Panel Box: Windows notifications for the panel's companion (off by default). When on, the agent reads the toasts Windows
/// itself keeps for the Action Center, read-only, and gives the paired panel the app name, the title and the text of the
/// new ones; never images, buttons, links or anything older than a few minutes. Ignored apps are left out here, on the PC.
/// </summary>
public sealed class WindowsNotificationsConfig
{
    public const int MaxIgnored = 100, MaxName = 100;

    /// <summary>Only a JSON true reads notifications: a malformed value is off, and never keeps an earlier "on" running.</summary>
    [JsonConverter(typeof(OptInBoolJsonConverter))]
    public bool Enabled { get; set; }
    /// <summary>Apps whose notifications never reach the panel, by the name the panel shows ("WhatsApp") or part of their Windows app id.</summary>
    public List<string> Ignore { get; set; } = [];

    /// <summary>Why typed settings cannot be saved, or null. An ignored app must never be dropped from the list quietly.</summary>
    public static string? Invalid(WindowsNotificationsConfig? c)
    {
        var names = Clean(c?.Ignore);
        if (names.Count > MaxIgnored) return $"Windows notifications: at most {MaxIgnored} apps can be ignored";
        return names.FirstOrDefault(n => n.Length > MaxName) is { } name
            ? $"Windows notifications: \"{name[..30]}…\" is longer than {MaxName} characters" : null;
    }

    public static WindowsNotificationsConfig Normalized(WindowsNotificationsConfig? c)
    {
        c ??= new();
        c.Ignore = Clean(c.Ignore);
        return c;
    }

    private static List<string> Clean(List<string>? names) =>
        (names ?? []).Select(n => (n ?? "").Trim()).Where(n => n.Length > 0).Distinct(StringComparer.OrdinalIgnoreCase).ToList();

    /// <summary>True when an app is on the ignore list: its shown name, or a part of its Windows app id.</summary>
    public bool Ignores(string app, string appId) =>
        Ignore.Any(n => app.Equals(n, StringComparison.OrdinalIgnoreCase) || appId.Contains(n, StringComparison.OrdinalIgnoreCase));
}

/// <summary>One notification as the panel gets it.</summary>
public sealed record WindowsNotification(long Id, string App, string Title, string Text, long At);

/// <summary>
/// Panel Box: a Claude app project (or Code tab session) with notifications still in Windows' list: its name, how many
/// (a notification leaves the list when it is opened or dismissed, so this is what is still waiting) and the newest one's time.
/// </summary>
public sealed record ClaudeAppItem(string Name, string Kind, int Pending, long LastAt);

public static class WindowsNotifications
{
    public const int MaxTitle = 100, MaxText = 240, MaxItems = 5;
    /// <summary>Older notifications are never handed out: a panel that comes back after a while does not read out the past.</summary>
    public static readonly TimeSpan Fresh = TimeSpan.FromMinutes(10);

    private static readonly object Gate = new();
    private static (DateTime At, long Cursor, List<(WindowsNotification Item, string AppId)> Rows)? _last;

    private static string DatabasePath => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Microsoft", "Windows", "Notifications", "wpndatabase.db");

    /// <summary>
    /// What GET /api/work/notifications answers. Without <paramref name="after"/> (a panel that just started) only the
    /// cursor, so nothing from before is announced; with it, the new notifications after it, oldest first.
    /// </summary>
    public static object Feed(WindowsNotificationsConfig cfg, long? after, DateTime nowUtc)
    {
        if (!OperatingSystem.IsWindows()) return new { enabled = false, supported = false };
        if (!cfg.Enabled) return new { enabled = false, supported = true };
        try
        {
            var (cursor, rows) = Read();
            if (after is not { } from || from <= 0) return new { enabled = true, supported = true, cursor, items = Array.Empty<WindowsNotification>() };
            var oldest = new DateTimeOffset(nowUtc - Fresh).ToUnixTimeMilliseconds();
            var items = Select(rows, from, oldest, cfg);
            return new { enabled = true, supported = true, cursor = Math.Max(cursor, from), items };
        }
        catch (Exception e) when (e is IOException or DllNotFoundException or EntryPointNotFoundException or UnauthorizedAccessException)
        {
            return new { enabled = true, supported = true, error = "Windows notifications can't be read: " + e.Message };
        }
    }

    /// <summary>How far back the Claude app summary looks.</summary>
    public static readonly TimeSpan ClaudeAppWindow = TimeSpan.FromDays(7);
    public const int MaxClaudeAppItems = 20;

    /// <summary>
    /// What GET /api/work/claude-app answers: the Claude desktop app's projects and Code tab sessions that have notifications
    /// still in Windows' list, from their titles only (never the text). Off with the Windows notifications setting, and
    /// empty while the Claude app is on the ignore list.
    /// </summary>
    public static object ClaudeAppFeed(WindowsNotificationsConfig cfg, DateTime nowUtc)
    {
        if (!OperatingSystem.IsWindows()) return new { enabled = false, supported = false };
        if (!cfg.Enabled) return new { enabled = false, supported = true };
        try
        {
            var rows = Sqlite.ReadClaudeToasts(DatabasePath);
            var oldest = new DateTimeOffset(nowUtc - ClaudeAppWindow).ToUnixTimeMilliseconds();
            List<ClaudeAppItem> items = rows.Count > 0 && cfg.Ignores("Claude", rows[0].AppId) ? [] : SummarizeClaudeApp(rows, oldest);
            return new { enabled = true, supported = true, items };
        }
        catch (Exception e) when (e is IOException or DllNotFoundException or EntryPointNotFoundException or UnauthorizedAccessException)
        {
            return new { enabled = true, supported = true, error = "Windows notifications can't be read: " + e.Message };
        }
    }

    /// <summary>
    /// The Claude app's toasts grouped by what they are about: a project ("group-chan_…") or a Code tab session
    /// ("session-local_…"), named by the toast's header title (else its first line), newest first.
    /// </summary>
    public static List<ClaudeAppItem> SummarizeClaudeApp(IEnumerable<(long Arrival, string Payload, string Group, string AppId)> rows, long oldestMs)
    {
        var groups = new Dictionary<string, (string Name, string Kind, int Pending, long LastAt)>(StringComparer.Ordinal);
        foreach (var (arrival, payload, group, _) in rows)
        {
            var at = FileTimeToUnixMs(arrival);
            if (at < oldestMs) continue;
            var (headerId, headerTitle) = ToastHeader(payload);
            var key = headerId ?? group;
            var kind = key.StartsWith("group-chan_", StringComparison.Ordinal) ? "project"
                : key.StartsWith("session-local_", StringComparison.Ordinal) ? "session" : null;
            if (kind is null) continue;
            var name = headerTitle ?? ParseToast(payload)?.Title;
            if (string.IsNullOrWhiteSpace(name)) continue;
            groups[key] = groups.TryGetValue(key, out var had)
                ? (at > had.LastAt ? name : had.Name, kind, had.Pending + 1, Math.Max(had.LastAt, at))
                : (name, kind, 1, at);
        }
        return groups.Values.OrderByDescending(g => g.LastAt).Take(MaxClaudeAppItems)
            .Select(g => new ClaudeAppItem(g.Name, g.Kind, g.Pending, g.LastAt)).ToList();
    }

    /// <summary>A toast's &lt;header id title&gt;, cleaned; nulls when it has none or the XML is broken.</summary>
    internal static (string? Id, string? Title) ToastHeader(string xml)
    {
        if (string.IsNullOrWhiteSpace(xml)) return (null, null);
        try
        {
            var header = XDocument.Parse(xml).Root?.Element("header");
            var id = ((string?)header?.Attribute("id"))?.Trim();
            var title = header?.Attribute("title") is { } t ? Cut(Tidy(t.Value), MaxTitle) : null;
            return (string.IsNullOrEmpty(id) ? null : id, string.IsNullOrEmpty(title) ? null : title);
        }
        catch (System.Xml.XmlException) { return (null, null); }
    }

    /// <summary>The new ones after a cursor, recent enough and not ignored, oldest first, at most <see cref="MaxItems"/>.</summary>
    public static List<WindowsNotification> Select(IEnumerable<(WindowsNotification Item, string AppId)> rows, long after, long oldestMs, WindowsNotificationsConfig cfg) =>
        rows.Where(r => r.Item.Id > after && r.Item.At >= oldestMs && !cfg.Ignores(r.Item.App, r.AppId))
            .OrderBy(r => r.Item.Id).TakeLast(MaxItems).Select(r => r.Item).ToList();

    /// <summary>The newest toasts, read at most every 3 seconds however many panels ask.</summary>
    private static (long Cursor, List<(WindowsNotification Item, string AppId)> Rows) Read()
    {
        lock (Gate)
        {
            if (_last is { } c && DateTime.UtcNow - c.At < TimeSpan.FromSeconds(3)) return (c.Cursor, c.Rows);
            var (cursor, rows) = Sqlite.ReadToasts(DatabasePath);
            var list = new List<(WindowsNotification, string)>();
            foreach (var (order, arrival, payload, appId) in rows)
            {
                if (ParseToast(payload) is not { } t) continue;
                list.Add((new WindowsNotification(order, AppName(appId), t.Title, t.Text, FileTimeToUnixMs(arrival)), appId));
            }
            _last = (DateTime.UtcNow, cursor, list);
            return (cursor, list);
        }
    }

    /// <summary>The title and the text of a toast's XML: its first text line, and the others joined. Null without text.</summary>
    public static (string Title, string Text)? ParseToast(string xml)
    {
        if (string.IsNullOrWhiteSpace(xml)) return null;
        XDocument doc;
        try { doc = XDocument.Parse(xml); }
        catch (System.Xml.XmlException) { return null; }
        var binding = doc.Root?.Element("visual")?.Elements("binding").FirstOrDefault();
        if (binding is null) return null;
        var lines = binding.Elements("text")
            .Where(t => (string?)t.Attribute("placement") != "attribution")
            .Select(t => Tidy(t.Value)).Where(t => t.Length > 0).ToList();
        if (lines.Count == 0) return null;
        return (Cut(lines[0], MaxTitle), Cut(string.Join(" · ", lines.Skip(1)), MaxText));
    }

    private static readonly Regex StoreSuffix = new("_[a-z0-9]{13}$", RegexOptions.Compiled);
    private static readonly Regex CamelGap = new("(?<=[a-z])(?=[A-Z])", RegexOptions.Compiled);

    /// <summary>
    /// A readable app name from the id Windows files a toast under: "5319275A.WhatsAppDesktop_cv1g1gvanyjgm!App" is
    /// "WhatsApp", "Microsoft.Windows.Explorer" is "Explorer", "{…}\Notepad.exe" is "Notepad".
    /// </summary>
    public static string AppName(string? appId)
    {
        var s = (appId ?? "").Trim();
        if (s.Length == 0) return "Windows";
        var bang = s.IndexOf('!');
        if (bang > 0) s = s[..bang];
        s = s[(s.LastIndexOfAny(['\\', '/']) + 1)..];
        if (s.EndsWith(".exe", StringComparison.OrdinalIgnoreCase)) s = s[..^4];
        else
        {
            s = StoreSuffix.Replace(s, "");
            var dot = s.LastIndexOf('.');
            if (dot >= 0 && dot < s.Length - 1) s = s[(dot + 1)..];
        }
        if (s.Length > 7 && s.EndsWith("Desktop", StringComparison.Ordinal)) s = s[..^7];
        if (s.Length == 0) return "Windows";
        // "SecurityAndMaintenance" reads better spaced; a brand such as "WhatsApp" or "OneNote" keeps its spelling
        if (CamelGap.Matches(s).Count >= 2) s = CamelGap.Replace(s, " ");
        return Cut(s, 40);
    }

    /// <summary>A Windows FILETIME (100 ns ticks since 1601, UTC) as Unix milliseconds; 0 for nothing usable.</summary>
    public static long FileTimeToUnixMs(long fileTime)
    {
        if (fileTime <= 0) return 0;
        try { return new DateTimeOffset(DateTime.FromFileTimeUtc(fileTime)).ToUnixTimeMilliseconds(); }
        catch (ArgumentOutOfRangeException) { return 0; }
    }

    private static string Tidy(string s)
    {
        var b = new StringBuilder(s.Length);
        foreach (var ch in s) b.Append(char.IsControl(ch) ? ' ' : ch);
        return Regex.Replace(b.ToString(), @"\s+", " ").Trim();
    }

    private static string Cut(string s, int max) => s.Length <= max ? s : s[..(max - 1)].TrimEnd() + "…";

    /// <summary>
    /// The toasts, read-only, through the SQLite Windows itself ships (winsqlite3.dll), so the agent carries no database
    /// library. Only the newest rows and only the columns used: order, arrival time, XML payload and the app's id.
    /// </summary>
    private static class Sqlite
    {
        private const int OpenReadOnly = 0x1, Ok = 0, Row = 100;
        private const string Lib = "winsqlite3.dll";
        // Each import loads only from System32, never from the agent's folder or the current directory.

        [DllImport(Lib), DefaultDllImportSearchPaths(DllImportSearchPath.System32)] private static extern int sqlite3_open_v2(byte[] filename, out nint db, int flags, nint vfs);
        [DllImport(Lib), DefaultDllImportSearchPaths(DllImportSearchPath.System32)] private static extern int sqlite3_busy_timeout(nint db, int ms);
        [DllImport(Lib), DefaultDllImportSearchPaths(DllImportSearchPath.System32)] private static extern int sqlite3_prepare_v2(nint db, byte[] sql, int bytes, out nint stmt, nint tail);
        [DllImport(Lib), DefaultDllImportSearchPaths(DllImportSearchPath.System32)] private static extern int sqlite3_step(nint stmt);
        [DllImport(Lib), DefaultDllImportSearchPaths(DllImportSearchPath.System32)] private static extern long sqlite3_column_int64(nint stmt, int col);
        [DllImport(Lib), DefaultDllImportSearchPaths(DllImportSearchPath.System32)] private static extern nint sqlite3_column_blob(nint stmt, int col);
        [DllImport(Lib), DefaultDllImportSearchPaths(DllImportSearchPath.System32)] private static extern int sqlite3_column_bytes(nint stmt, int col);
        [DllImport(Lib), DefaultDllImportSearchPaths(DllImportSearchPath.System32)] private static extern int sqlite3_finalize(nint stmt);
        [DllImport(Lib), DefaultDllImportSearchPaths(DllImportSearchPath.System32)] private static extern int sqlite3_close_v2(nint db);

        private const string LatestToasts =
            "SELECT n.[Order], n.ArrivalTime, n.Payload, COALESCE(h.PrimaryId, '') FROM Notification n " +
            "LEFT JOIN NotificationHandler h ON h.RecordId = n.HandlerId " +
            "WHERE n.Type = 'toast' ORDER BY n.[Order] DESC LIMIT 30";
        private const string MaxOrder = "SELECT COALESCE(MAX([Order]), 0) FROM Notification";
        // the Claude desktop app's own toasts (its id is "Claude_<publisher>!Claude"), newest first
        private const string ClaudeToasts =
            "SELECT n.ArrivalTime, n.Payload, COALESCE(n.[Group], ''), h.PrimaryId FROM Notification n " +
            "JOIN NotificationHandler h ON h.RecordId = n.HandlerId " +
            "WHERE n.Type = 'toast' AND h.PrimaryId LIKE 'Claude!_%!!Claude' ESCAPE '!' ORDER BY n.[Order] DESC LIMIT 200";

        public static List<(long Arrival, string Payload, string Group, string AppId)> ReadClaudeToasts(string path)
        {
            if (!File.Exists(path)) throw new FileNotFoundException("The Windows notification database is missing");
            if (sqlite3_open_v2(Utf8(path), out var db, OpenReadOnly, 0) != Ok)
            {
                if (db != 0) sqlite3_close_v2(db);
                throw new IOException("The Windows notification database can't be opened");
            }
            try
            {
                sqlite3_busy_timeout(db, 1000);
                var rows = new List<(long, string, string, string)>();
                Query(db, ClaudeToasts, s => rows.Add((sqlite3_column_int64(s, 0), Text(s, 1), Text(s, 2), Text(s, 3))));
                return rows;
            }
            finally { sqlite3_close_v2(db); }
        }

        public static (long Cursor, List<(long Order, long Arrival, string Payload, string AppId)> Rows) ReadToasts(string path)
        {
            if (!File.Exists(path)) throw new FileNotFoundException("The Windows notification database is missing");
            if (sqlite3_open_v2(Utf8(path), out var db, OpenReadOnly, 0) != Ok)
            {
                if (db != 0) sqlite3_close_v2(db);
                throw new IOException("The Windows notification database can't be opened");
            }
            try
            {
                sqlite3_busy_timeout(db, 1000);
                long cursor = 0;
                Query(db, MaxOrder, s => cursor = sqlite3_column_int64(s, 0));
                var rows = new List<(long, long, string, string)>();
                Query(db, LatestToasts, s => rows.Add((sqlite3_column_int64(s, 0), sqlite3_column_int64(s, 1), Text(s, 2), Text(s, 3))));
                return (cursor, rows);
            }
            finally { sqlite3_close_v2(db); }
        }

        private static void Query(nint db, string sql, Action<nint> row)
        {
            var bytes = Utf8(sql);
            if (sqlite3_prepare_v2(db, bytes, bytes.Length, out var stmt, 0) != Ok)
                throw new IOException("The Windows notification database has an unexpected layout");
            try { while (sqlite3_step(stmt) == Row) row(stmt); }
            finally { sqlite3_finalize(stmt); }
        }

        /// <summary>A text or blob column as UTF-8 text (the payload is XML), at most 64 KB of it.</summary>
        private static string Text(nint stmt, int col)
        {
            var p = sqlite3_column_blob(stmt, col);
            var n = Math.Min(sqlite3_column_bytes(stmt, col), 64 * 1024);
            if (p == 0 || n <= 0) return "";
            var buf = new byte[n];
            Marshal.Copy(p, buf, 0, n);
            return Encoding.UTF8.GetString(buf).TrimStart('\uFEFF');
        }

        private static byte[] Utf8(string s) => Encoding.UTF8.GetBytes(s + "\0");
    }
}
