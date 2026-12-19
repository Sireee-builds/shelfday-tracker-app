using System;
using System.Drawing;
using System.IO;
using System.Text;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Shelfday")]
[assembly: AssemblyDescription("Local product expiry tracker")]
[assembly: AssemblyVersion("1.4.1.0")]

static class Program {
#if CHECK
    public static string dir=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"qa-profile");
    const string lockName="Local\\Shelfday_Test_1";
#else
    public static string dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Shelfday");
    const string lockName="Local\\Shelfday_1";
#endif
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h,int n);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
    public static EventWaitHandle reopen;
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    public static byte[] Bytes(string name){
        using(var input=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using(var dest=new MemoryStream()){input.CopyTo(dest);return dest.ToArray();}
    }
    static Assembly Resolve(object sender,ResolveEventArgs e) {
        var name=new AssemblyName(e.Name).Name;
        if(name=="Microsoft.Web.WebView2.Core" || name=="Microsoft.Web.WebView2.WinForms")return Assembly.Load(Bytes(name));
        return null;
    }
    [STAThread] static void Main(){
        bool created;
        using(reopen=new EventWaitHandle(false,EventResetMode.AutoReset,lockName+"_reopen"))
        using(var mutex=new Mutex(true,lockName,out created)){
            if(!created){
                reopen.Set();
                var current=System.Diagnostics.Process.GetCurrentProcess();
                foreach(var p in System.Diagnostics.Process.GetProcessesByName(current.ProcessName)){
                    if(p.Id==current.Id || p.MainWindowTitle!="Shelfday") continue;
                    IntPtr h=p.MainWindowHandle;
                    if(IsIconic(h)) ShowWindow(h,9);
                    SetForegroundWindow(h);
                }
                return;
            }
            try {
                SetProcessDPIAware();
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                AppDomain.CurrentDomain.AssemblyResolve+=Resolve;
                Directory.CreateDirectory(dir);
                var loader=Path.Combine(dir,"WebView2Loader.dll");
                var actual=Bytes("loader");
                if(!File.Exists(loader) || !actual.SequenceEqual(File.ReadAllBytes(loader)))File.WriteAllBytes(loader,actual);
                Run();
            } catch(Exception e){Fail(e);}
        }
    }
    public static void Fail(Exception e){
#if CHECK
        File.WriteAllText("error.log",e.ToString());
#else
        MessageBox.Show("Shelfday could not start. Check that Microsoft Edge WebView2 is installed and local storage is writable.\n\n"+e.Message,"Shelfday");
#endif
    }
    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
    static void Run(){Application.Run(new ShelfForm());}
}
class Request {
    public int id {get;set;}
    public string op {get;set;}
    public string value {get;set;}
}
class ShelfForm : Form {
    // Intercept the only valid page in memory. No server or DNS is used.
    const string origin="https://shelfday.invalid/";
    WebView2 view;
    readonly string file=Path.Combine(Program.dir,"products.json");
    readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=26000000};
    bool writing;
    WindowsShare shares;
    ReminderTray tray;
    bool quitting;
    RegisteredWaitHandle waiter;
    void OpenShelf(){
        if(IsDisposed)return;
        if(!Visible)Show();
        if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
        Activate();Program.SetForegroundWindow(Handle);
    }
    Rectangle desktopBounds;
    float scale;
    bool wasMaximized;
    public ShelfForm() {
        CoreWebView2Environment.SetLoaderDllFolderPath(Program.dir);
        Text="Shelfday";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        tray=new ReminderTray(Icon,OpenShelf,()=>{if(!writing){quitting=true;Close();}});
        BackColor=Color.White;
        AutoScaleMode=AutoScaleMode.None;
        StartPosition=FormStartPosition.CenterScreen;
        var a=Screen.PrimaryScreen.WorkingArea;
        using(Graphics g=Graphics.FromHwnd(IntPtr.Zero))scale=g.DpiX/96f;
        MinimumSize=new Size((int)(350*scale),(int)(480*scale));
        Size=new Size(Math.Min(a.Width,(int)(1230*scale)),Math.Min(a.Height,(int)(830*scale)));
        view=new WebView2{Dock=DockStyle.Fill,AllowExternalDrop=true};
        Controls.Add(view);
        Shown+=Init;
        FormClosed+=(s,e)=>{if(waiter!=null)waiter.Unregister(null);tray.Dispose();if(shares!=null)shares.Dispose();};
        FormClosing+=(s,e)=>{
            if(writing){e.Cancel=true;return;}
            if(!quitting && e.CloseReason==CloseReason.UserClosing && tray.Active){
                e.Cancel=true;
                view.CoreWebView2.ExecuteScriptAsync("if(typeof stop==='function' && document.getElementById('scanner').open)document.getElementById('scanner').close()");
                Hide();
            }
        };
    }
    async void Init(object s,EventArgs e){
        try {
            waiter=ThreadPool.RegisterWaitForSingleObject(Program.reopen,(o,t)=>{
                try{BeginInvoke((Action)OpenShelf);}catch(InvalidOperationException){}
            },null,-1,false);
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Program.dir,"View"));
            await view.EnsureCoreWebView2Async(env);
            var core=view.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.IsStatusBarEnabled=false;
            core.Settings.IsBuiltInErrorPageEnabled=false;
            core.Settings.IsGeneralAutofillEnabled=false;
            core.Settings.IsPasswordAutosaveEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.NewWindowRequested+=(obj,ev)=>ev.Handled=true;
            core.NavigationStarting+=(obj,ev)=>{ev.Cancel=ev.Uri!=origin;};
            core.PermissionRequested+=(obj,ev)=>{
                if(ev.Uri!=origin || ev.PermissionKind!=CoreWebView2PermissionKind.Camera)
                    ev.State=CoreWebView2PermissionState.Deny;
                else ev.SavesInProfile=false;
            };
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(obj,ev)=>{
                if(ev.Request.Uri==origin && ev.ResourceContext==CoreWebView2WebResourceContext.Document){
                    ev.Response=env.CreateWebResourceResponse(new MemoryStream(Program.Bytes("app")),200,"OK","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\n");
                }else ev.Response=env.CreateWebResourceResponse(null,403,"Local only","");
            };
            core.WebMessageReceived+=Message;
            core.Navigate(origin);
        }catch(Exception ex){Program.Fail(ex);Close();}
    }
    async void Message(object s,CoreWebView2WebMessageReceivedEventArgs e){
        if(e.Source!=origin)return;
        int id=-1;
        string result="",error=null;
        try{
            var msg=json.Deserialize<Request>(e.WebMessageAsJson);
            id=msg.id;
            switch(msg.op){
                case "alerts":
                    result=tray.Configure(json.Deserialize<DailyAlerts>(msg.value));
                    break;
                case "testAlert":
                    tray.Test(msg.value);
                    result="ok";
                    break;
                case "size":
                    if(msg.value=="phone"){
                        wasMaximized=WindowState==FormWindowState.Maximized;
                        WindowState=FormWindowState.Normal;
                        desktopBounds=Bounds;
                        Rectangle area=Screen.FromControl(this).WorkingArea;
                        ClientSize=new Size((int)(390*scale),(int)(844*scale));
                        Height=Math.Min(area.Height,Height);
                        Location=new Point(area.Left+(area.Width-Width)/2,area.Top+(area.Height-Height)/2);
                    }else{
                        WindowState=FormWindowState.Normal;
                        if(!desktopBounds.IsEmpty)Bounds=desktopBounds;
                        else Width=(int)(1200*scale);
                        if(wasMaximized)WindowState=FormWindowState.Maximized;
                    }
                    break;
                case "read":
                    result=File.Exists(file)?File.ReadAllText(file):"";
                    break;
                case "save":
                    if(writing)throw new Exception("A save is still in progress.");
                    if(msg.value.Length>8000000)throw new Exception("Shelf is too large. Save a backup and remove older archived items.");
                    json.DeserializeObject(msg.value);
                    writing=true;
                    try{
                        File.WriteAllText(file+".new",msg.value,new UTF8Encoding(false));
                        if(File.Exists(file))File.Replace(file+".new",file,null);
                        else File.Move(file+".new",file);
                    }finally{writing=false;}
                    break;
                case "ocr":
                    result=await Task.Run(()=>LabelReader.Read(Convert.FromBase64String(msg.value)));
                    break;
                case "savePDF":
                case "sharePDF":
                case "saveBackup":
                case "shareBackup":
                    bool pdf=msg.op.EndsWith("PDF");
                    bool share=msg.op.StartsWith("share");
                    string ext=pdf?"pdf":"json";
                    string title=pdf?"Shelfday report":"Shelfday backup";
                    await Task.Yield();
                    using(var d=new SaveFileDialog{Title=share?"Save a copy before sharing":"Save "+title, Filter=title+" (*."+ext+")|*."+ext, FileName=title+" "+DateTime.Today.ToString("yyyy-MM-dd")+"."+ext,DefaultExt=ext}){
#if CHECK
                        d.FileName=Path.Combine(Program.dir,"test-report."+ext);
                        {
#else
                        if(d.ShowDialog(this)==DialogResult.OK){
#endif
                            var target=Path.GetFullPath(d.FileName);
                            if(!Path.GetExtension(target).Equals("."+ext,StringComparison.OrdinalIgnoreCase)||target.Equals(file,StringComparison.OrdinalIgnoreCase))
                                throw new Exception("Choose a separate ."+ext+" file.");
                            if(pdf)File.WriteAllBytes(target,Convert.FromBase64String(msg.value));
                            else File.WriteAllText(target,msg.value,new UTF8Encoding(false));
                            result="saved";
                            if(share){
                                try{
                                    if(shares==null)shares=new WindowsShare(Handle);
                                    await shares.Prepare(target);
#if !CHECK
                                    shares.Show();
#endif
                                    result="ready";
                                }catch(Exception ex){throw new Exception("Copy saved. Windows sharing could not open. "+ex.Message);}
                            }
                        }
                    }
                    break;
#if CHECK
                case "probeSummary":
                    result=json.Deserialize<DailyAlerts>(msg.value).Summary(DateTime.Now);
                    break;
                case "report":
                    quitting=true;
                    File.WriteAllText("result.json",msg.value);
                    using(var stream=File.Create("host.png"))await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
                    Close();
                    return;
#endif
                default: throw new Exception("Unknown request.");
            }
        }catch(Exception ex){error=ex.Message;}
        if(!IsDisposed && !view.IsDisposed)view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new { id,result,error }));
    }
}

