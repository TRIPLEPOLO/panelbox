using PhoneBox.Agent;
using Xunit;

/// <summary>Panel Box: no automatic updates, and releases only from its own repository (each one is reviewed first).</summary>
public class PanelBoxUpdateDefaultsTests
{
    [Fact]
    public void NewConfigDoesNotUpdateAutomaticallyAndUsesTheForkRepo()
    {
        var updates = new UpdateConfig();
        Assert.False(updates.Auto);
        Assert.Equal("TRIPLEPOLO/panelbox", updates.Repo);
    }

    [Fact]
    public void AnEmptyRepoFallsBackToTheForkNotUpstream()
    {
        var path = Path.Combine(Path.GetTempPath(), $"pb-updates-{Guid.NewGuid():N}.json");
        File.WriteAllText(path, """{"updates":{"repo":""}}""");
        try
        {
            var updates = new ConfigStore(path).Get().Updates;
            Assert.Equal("TRIPLEPOLO/panelbox", updates.Repo);
            Assert.False(updates.Auto);
        }
        finally { File.Delete(path); }
    }
}
