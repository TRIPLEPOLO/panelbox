using PhoneBox.Agent;
using Xunit;

/// <summary>Panel Box: the "All Claude Code projects" list read from ~/.claude/projects.</summary>
public class ClaudeProjectsTests : IDisposable
{
    private readonly string _dir = Path.Combine(Path.GetTempPath(), $"pb-claude-projects-{Guid.NewGuid():N}");

    public void Dispose()
    {
        try { Directory.Delete(_dir, recursive: true); } catch (IOException) { }
    }

    private void Transcript(string folder, string session, string? cwd, DateTime written)
    {
        var dir = Path.Combine(_dir, "projects", folder);
        Directory.CreateDirectory(dir);
        var path = Path.Combine(dir, session + ".jsonl");
        var lines = new List<string> { """{"type":"queue-operation","sessionId":"x"}""" };
        if (cwd is not null)
            lines.Add($$"""{"type":"user","cwd":{{System.Text.Json.JsonSerializer.Serialize(cwd)}},"sessionId":"{{session}}"}""");
        File.WriteAllLines(path, lines);
        File.SetLastWriteTimeUtc(path, written);
    }

    [Fact]
    public void ListsEachProjectByItsFolderNameNewestFirst()
    {
        var old = new DateTime(2026, 12, 7, 13, 19, 0, DateTimeKind.Utc);
        var recent = new DateTime(2026, 12, 10, 11, 30, 0, DateTimeKind.Utc);
        Transcript("C--Users-me-OneDrive---Triplepolo-TRIPLEPOLO", "a", @"C:\Users\me\OneDrive - Triplepolo\TRIPLEPOLO", old);
        Transcript("C--Users-me-OneDrive---Triplepolo-TRIPLEPOLO", "b", @"C:\Users\me\OneDrive - Triplepolo\TRIPLEPOLO", old.AddHours(-1));
        Transcript("C--Users-me-Documents-02-proyectos-varios-claude", "c", @"C:\Users\me\Documents\02 proyectos varios claude", recent);

        var list = ClaudeProjects.Read(_dir);

        Assert.Equal(["02 proyectos varios claude", "TRIPLEPOLO"], list.Select(p => p.Name));
        Assert.Equal(2, list[1].Sessions);
        Assert.Equal(new DateTimeOffset(old).ToUnixTimeMilliseconds(), list[1].LastActive);
    }

    [Fact]
    public void LeavesOutScratchWorkspacesAndTranscriptsWithoutAFolder()
    {
        var at = new DateTime(2026, 12, 2, 15, 24, 0, DateTimeKind.Utc);
        Transcript("scratch", "a", @"C:\Users\me\AppData\Roaming\Claude\scratch-workspaces\x\scratch-2026-10-08", at);
        Transcript("nocwd", "b", null, at);
        Transcript("real", "c", "/home/me/code/panelbox", at);

        Assert.Equal(["panelbox"], ClaudeProjects.Read(_dir).Select(p => p.Name));
    }

    [Fact]
    public void FoldersWithTheSameCwdCountAsOneProject()
    {
        var at = new DateTime(2026, 12, 1, 0, 0, 0, DateTimeKind.Utc);
        Transcript("one", "a", "/home/me/code/app", at);
        Transcript("two", "b", "/home/me/code/app/", at.AddDays(1));

        var only = Assert.Single(ClaudeProjects.Read(_dir));
        Assert.Equal(2, only.Sessions);
        Assert.Equal(new DateTimeOffset(at.AddDays(1)).ToUnixTimeMilliseconds(), only.LastActive);
    }

    [Fact]
    public void NoProjectsFolderMeansNoProjects() => Assert.Empty(ClaudeProjects.Read(_dir));

    private void Rollout(string sub, string day, string name, string payloadJson, DateTime written)
    {
        var dir = Path.Combine(_dir, "codex", sub, day);
        Directory.CreateDirectory(dir);
        var path = Path.Combine(dir, $"rollout-{name}.jsonl");
        File.WriteAllLines(path, [$$"""{"timestamp":"2026-12-10T12:00:00Z","type":"session_meta","payload":{{payloadJson}}}""",
            """{"type":"event_msg","payload":{"type":"task_started"}}"""]);
        File.SetLastWriteTimeUtc(path, written);
    }

    private static string Payload(string cwd, string extra = "") =>
        $$"""{"id":"x","cwd":{{System.Text.Json.JsonSerializer.Serialize(cwd)}}{{extra}},"instructions":"{{new string('i', 200)}}"}""";

    [Fact]
    public void CodexProjectsAreListedAndMergedWithClaudeOnesByFolder()
    {
        var at = new DateTime(2026, 12, 9, 10, 0, 0, DateTimeKind.Utc);
        Transcript("tp", "a", @"C:\Users\me\OneDrive - Triplepolo\TRIPLEPOLO", at);
        Rollout("sessions", "2026/12/10", "a", Payload(@"C:\Users\me\OneDrive - Triplepolo\TRIPLEPOLO\"), at.AddDays(1));
        Rollout("archived_sessions", "", "b", Payload(@"C:\Users\me\code\tienda"), at.AddHours(-2));
        Rollout("sessions", "2026/12/09", "c", Payload(@"C:\Users\me\code\tienda"), at.AddHours(-1));

        var list = ClaudeProjects.Read(_dir, Path.Combine(_dir, "codex"));

        Assert.Equal(["TRIPLEPOLO", "tienda"], list.Select(p => p.Name));
        Assert.Equal((1, 1), (list[0].Sessions, list[0].Codex));
        Assert.Equal(new DateTimeOffset(at.AddDays(1)).ToUnixTimeMilliseconds(), list[0].LastActive);
        Assert.Equal((0, 2), (list[1].Sessions, list[1].Codex));
    }

    [Fact]
    public void CodexApprovalReviewsAndRolloutsWithoutAFolderAreLeftOut()
    {
        var at = new DateTime(2026, 12, 9, 10, 0, 0, DateTimeKind.Utc);
        Rollout("sessions", "d", "review", Payload("/home/me/app", ""","thread_source":"guardian_review" """), at);
        Rollout("sessions", "d", "guardian", Payload("/home/me/app", ""","source":{"subagent":{"other":"guardian"}}"""), at);
        Rollout("sessions", "d", "nocwd", """{"id":"x"}""", at);

        Assert.Empty(ClaudeProjects.Read(_dir, Path.Combine(_dir, "codex")));
    }

    [Fact]
    public void ACodexFirstRecordCutOffAfterItsFolderStillNamesIt()
    {
        var head = System.Text.Encoding.UTF8.GetBytes("""{"timestamp":"t","type":"session_meta","payload":{"id":"x","cwd":"/home/me/app","instructions":"long""");
        Assert.Equal("/home/me/app", ClaudeProjects.CodexCwd(head));
        Assert.Null(ClaudeProjects.CodexCwd("not json"u8));
    }
}
