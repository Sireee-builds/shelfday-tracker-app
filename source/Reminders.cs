using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Web.Script.Serialization;
using System.Windows.Forms;

// The desktop timer also runs when WebView2 is hidden or throttled.
sealed class AlertPeriod {
    public string start {get;set;}
    public string end {get;set;}
    public string name {get;set;}
}
sealed class DailyAlerts {
    public bool enabled {get;set;}
    public string time {get;set;}
    public string title {get;set;}
    public bool hideNames {get;set;}
    public string one {get;set;}
    public string many {get;set;}
    public string open {get;set;}
    public string exit {get;set;}
    public AlertPeriod[] products {get;set;}
    public string Summary(DateTime local) {
        if (!enabled || String.CompareOrdinal(local.ToString("HH:mm", System.Globalization.CultureInfo.InvariantCulture), time)<0) return null;
        string day=local.ToString("yyyy-MM-dd",System.Globalization.CultureInfo.InvariantCulture);
        var entries=products.Where(p=>String.CompareOrdinal(p.start,day)<=0 && String.CompareOrdinal(day,p.end)<=0).ToList();
        if (entries.Count==0) return null;
        if (hideNames) return entries.Count==1 ? one : many.Replace("{0}",entries.Count.ToString());
        return String.Join(", ",entries.Take(3).Select(p=>p.name))+(entries.Count>3?"  +"+(entries.Count-3):"");
    }
}
sealed class ReminderTray : IDisposable {
    readonly NotifyIcon icon;
    readonly Timer timer=new Timer {Interval=20000};
    readonly ContextMenuStrip menu=new ContextMenuStrip();
    readonly string marker=Path.Combine(Program.dir,"last-alert.txt");
    DailyAlerts plan;
    string lastDay="";
    public bool Active {get {return plan!=null && plan.enabled;}}
    public ReminderTray(Icon mark, Action open, Action quit) {
        icon=new NotifyIcon {Icon=mark,Text="Shelfday",ContextMenuStrip=menu};
        menu.Items.Add("Shelfday",null,(s,e)=>open());
        menu.Items.Add("Quit",null,(s,e)=>quit());
        icon.DoubleClick+=(s,e)=>open();
        icon.BalloonTipClicked+=(s,e)=>open();
        timer.Tick+=(s,e)=>Check();
        try { if(File.Exists(marker)) lastDay=File.ReadAllText(marker); } catch(IOException) {}
    }
    public string Configure(DailyAlerts changes){
        timer.Stop();
        plan=changes;
        icon.Visible=Active;
        if(!Active)return "off";
        menu.Items[0].Text=plan.open;
        menu.Items[1].Text=plan.exit;
        timer.Start();
        return Check();
    }
    public void Test(string text){
        if(!Active)throw new InvalidOperationException("Enable reminders first.");
#if !CHECK
        icon.ShowBalloonTip(8000,"Shelfday",text,ToolTipIcon.Info);
#endif
    }
    string Check(){
        var when=DateTime.Now;
        string day=when.ToString("yyyy-MM-dd",System.Globalization.CultureInfo.InvariantCulture);
        if(!Active || day==lastDay)return "scheduled";
        var summary=plan.Summary(when);
        if(String.IsNullOrWhiteSpace(summary))return "scheduled";
        try {
#if !CHECK
            icon.ShowBalloonTip(10000,"Shelfday · "+plan.title,summary,ToolTipIcon.Info);
#endif
            lastDay=day;
            File.WriteAllText(marker,day);
            return "sent";
        }catch(Exception){return "error";}
    }
    public void Dispose(){timer.Dispose();icon.Visible=false;icon.Dispose();menu.Dispose();}
}
