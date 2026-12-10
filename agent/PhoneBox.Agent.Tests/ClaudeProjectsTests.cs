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
}
