using PhoneBox.Agent;
using Xunit;

/// <summary>Panel Box: Windows notifications for the companion: parsing toasts, app names, the ignore list and what is handed out.</summary>
public class WindowsNotificationsTests
{
    [Fact]
    public void ToastGivesItsFirstLineAsTitleAndTheRestAsText()
    {
        const string xml = """
            <toast launch="x"><visual><binding template="ToastGeneric">
              <text>Ana</text><text>¿Almorzamos a la una?</text><text>Responde cuando puedas</text>
              <image src="file:///c:/x.png"/>
            </binding></visual><actions><action content="Reply" arguments="r"/></actions></toast>
            """;
        var t = WindowsNotifications.ParseToast(xml);
        Assert.NotNull(t);
        Assert.Equal("Ana", t.Value.Title);
        Assert.Equal("¿Almorzamos a la una? · Responde cuando puedas", t.Value.Text);
    }

    [Fact]
    public void ToastWithoutTextOrBrokenXmlGivesNothing()
    {
        Assert.Null(WindowsNotifications.ParseToast("<toast><visual><binding template=\"ToastGeneric\"><image src=\"a\"/></binding></visual></toast>"));
        Assert.Null(WindowsNotifications.ParseToast("<toast><visual><binding>"));
        Assert.Null(WindowsNotifications.ParseToast(""));
    }

    [Fact]
    public void AttributionLinesAreLeftOutAndLongTextIsCut()
    {
        var body = new string('a', 400);
        var xml = $"<?xml version=\"1.0\" encoding=\"utf-8\"?><toast><visual><binding template=\"ToastGeneric\"><text>Title</text><text placement=\"attribution\">Via app</text><text>{body}</text></binding></visual></toast>";
        var t = WindowsNotifications.ParseToast(xml)!.Value;
        Assert.Equal("Title", t.Title);
        Assert.Equal(WindowsNotifications.MaxText, t.Text.Length);
        Assert.EndsWith("…", t.Text);
        Assert.DoesNotContain("Via app", t.Text);
    }

    [Theory]
    [InlineData("5319275A.WhatsAppDesktop_cv1g1gvanyjgm!App", "WhatsApp")]
    [InlineData("Microsoft.Windows.Explorer", "Explorer")]
    [InlineData(@"{6D809377-6AF0-444B-8957-A3773F02200E}\Notepad++\notepad++.exe", "notepad++")]
    [InlineData("Windows.SystemToast.SecurityAndMaintenance", "Security And Maintenance")]
    [InlineData("MSTeams_8wekyb3d8bbwe!MSTeams", "MSTeams")]
    [InlineData("Chrome", "Chrome")]
    [InlineData("", "Windows")]
    [InlineData(null, "Windows")]
    public void AppNamesAreReadable(string? appId, string expected) =>
        Assert.Equal(expected, WindowsNotifications.AppName(appId));

    [Fact]
    public void FileTimeBecomesUnixMilliseconds()
    {
        var when = new DateTime(2026, 12, 10, 15, 0, 0, DateTimeKind.Utc);
        Assert.Equal(new DateTimeOffset(when).ToUnixTimeMilliseconds(), WindowsNotifications.FileTimeToUnixMs(when.ToFileTimeUtc()));
        Assert.Equal(0, WindowsNotifications.FileTimeToUnixMs(0));
        Assert.Equal(0, WindowsNotifications.FileTimeToUnixMs(-5));
    }

    private static (WindowsNotification, string) Row(long id, string app, long at, string appId = "") =>
        (new WindowsNotification(id, app, "t" + id, "", at), appId == "" ? app : appId);

    [Fact]
    public void OnlyNewRecentAndNotIgnoredOnesAreHandedOutOldestFirst()
    {
        var cfg = WindowsNotificationsConfig.Normalized(new() { Enabled = true, Ignore = ["whatsapp", " ", "Teams"] });
        var rows = new[]
        {
            Row(12, "Outlook", 5_000),
            Row(10, "Outlook", 5_000),                     // not after the cursor
            Row(11, "Outlook", 500),                       // too old
            Row(13, "WhatsApp", 5_000, "5319275A.WhatsAppDesktop_cv1g1gvanyjgm!App"),
            Row(14, "MSTeams", 5_000, "MSTeams_8wekyb3d8bbwe!MSTeams"),   // ignored by part of its id
            Row(15, "Slack", 6_000),
        };
        var got = WindowsNotifications.Select(rows, after: 10, oldestMs: 1_000, cfg);
        Assert.Equal([12L, 15L], got.Select(n => n.Id));
    }

    [Fact]
    public void AtMostAFewAreHandedOutAndTheyAreTheNewest()
    {
        var cfg = new WindowsNotificationsConfig { Enabled = true };
        var rows = Enumerable.Range(1, 12).Select(i => Row(i, "App", 9_000));
        var got = WindowsNotifications.Select(rows, after: 0, oldestMs: 0, cfg);
        Assert.Equal(Enumerable.Range(8, 5).Select(i => (long)i), got.Select(n => n.Id));
    }

    [Fact]
    public void OffByDefaultAndTheFeedSaysSoWithoutReading()
    {
        var cfg = new WindowsNotificationsConfig();
        Assert.False(cfg.Enabled);
        var json = System.Text.Json.JsonSerializer.Serialize(WindowsNotifications.Feed(cfg, 5, DateTime.UtcNow));
        Assert.Contains("\"enabled\":false", json);
        Assert.DoesNotContain("items", json);
    }

    [Fact]
    public void IgnoreListIsCleanedAndLimited()
    {
        var c = WindowsNotificationsConfig.Normalized(new() { Ignore = [" WhatsApp ", "whatsapp", "", "Slack"] });
        Assert.Equal(["WhatsApp", "Slack"], c.Ignore);
        Assert.Null(WindowsNotificationsConfig.Invalid(c));
        Assert.NotNull(WindowsNotificationsConfig.Invalid(new() { Ignore = [new string('x', 101)] }));
        Assert.NotNull(WindowsNotificationsConfig.Invalid(new() { Ignore = Enumerable.Range(0, 101).Select(i => "app" + i).ToList() }));
    }

    [Fact]
    public void OnlyAJsonTrueSwitchesItOn()
    {
        var opts = new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true };
        Assert.True(System.Text.Json.JsonSerializer.Deserialize<WindowsNotificationsConfig>("""{"enabled":true}""", opts)!.Enabled);
        Assert.False(System.Text.Json.JsonSerializer.Deserialize<WindowsNotificationsConfig>("""{"enabled":"yes"}""", opts)!.Enabled);
        Assert.False(System.Text.Json.JsonSerializer.Deserialize<WindowsNotificationsConfig>("""{"enabled":1}""", opts)!.Enabled);
    }

    private static (long, string, string, string) Toast(DateTime at, string? headerId, string? headerTitle, string first, string group = "")
    {
        var header = headerId is null ? "" : "<header id=\"" + headerId + "\" title=\"" + headerTitle + "\" arguments=\"\"/>";
        var xml = "<toast>" + header + "<visual><binding template=\"ToastGeneric\"><text>" + first + "</text><text>body</text></binding></visual></toast>";
        return (at.ToFileTimeUtc(), xml, group, "Claude_pzs8sxrjxfjjc!Claude");
    }

    [Fact]
    public void ClaudeAppToastsAreGroupedByProjectAndSessionByTitleOnly()
    {
        var now = new DateTime(2026, 12, 10, 17, 0, 0, DateTimeKind.Utc);
        var rows = new[]
        {
            Toast(now.AddMinutes(-3), "group-chan_aaa", "Panel Box", "Panel Box"),
            Toast(now.AddMinutes(-13), "group-chan_bbb", "Triplepolo", "Triplepolo"),
            Toast(now.AddMinutes(-20), "group-chan_aaa", "Panel Box", "Panel Box"),
            Toast(now.AddMinutes(-17), "session-local_123", "Regla Gmail", "Regla Gmail"),
            Toast(now.AddMinutes(-30), null, null, "Triplepolo", group: "group-chan_bbb"),   // an older toast without a header
            Toast(now.AddDays(-8), "group-chan_ccc", "Old", "Old"),                          // past the window
            Toast(now.AddMinutes(-5), "something-else", "Other", "Other"),                   // not a project or session
        };
        var got = WindowsNotifications.SummarizeClaudeApp(rows, new DateTimeOffset(now - WindowsNotifications.ClaudeAppWindow).ToUnixTimeMilliseconds());
        Assert.Equal([("Panel Box", "project", 2), ("Triplepolo", "project", 2), ("Regla Gmail", "session", 1)],
            got.Select(i => (i.Name, i.Kind, i.Pending)));
        Assert.Equal(new DateTimeOffset(now.AddMinutes(-3)).ToUnixTimeMilliseconds(), got[0].LastAt);
        Assert.DoesNotContain(got, i => i.Name.Contains("body"));
    }

    [Fact]
    public void ClaudeAppFeedIsOffWithTheSetting()
    {
        var json = System.Text.Json.JsonSerializer.Serialize(WindowsNotifications.ClaudeAppFeed(new WindowsNotificationsConfig(), DateTime.UtcNow));
        Assert.Contains("\"enabled\":false", json);
        Assert.DoesNotContain("items", json);
    }

    [Fact]
    public void AToastHeaderIsReadWhenThereIsOne()
    {
        Assert.Equal(("group-chan_x", "Triplepolo"), WindowsNotifications.ToastHeader("""<toast><header id="group-chan_x" title="Triplepolo" arguments=""/></toast>"""));
        Assert.Equal(((string?)null, (string?)null), WindowsNotifications.ToastHeader("<toast><visual/></toast>"));
        Assert.Equal(((string?)null, (string?)null), WindowsNotifications.ToastHeader("<toast"));
    }
}
