using System;
using System.IO;
using System.Windows.Forms;
using System.Drawing;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Reflection;
[assembly: AssemblyTitle("Ringko: Green Hell")]
[assembly: AssemblyProduct("Ringko: Green Hell — Nürburgring Time Trial")]
[assembly: AssemblyDescription("Ringko: Green Hell — Nürburgring Time Trial")]
[assembly: AssemblyVersion("0.67.0.0")]
class GameWindow : Form {
    WebView2 view = new WebView2();
    FormBorderStyle oldStyle;
    FormWindowState oldState;
    bool fullscreen;
    string game;
    Panel loading = new Panel();
    Label status = new Label();
    Button alternate = new Button();
    // Fallback for a single XInput pad if WebView does not expose a motor.
    [System.Runtime.InteropServices.DllImport("xinput1_4.dll")]
    static extern uint XInputSetState(uint i,ref uint motors);
    [System.Runtime.InteropServices.DllImport("xinput1_4.dll")]
    static extern uint XInputGetState(uint i,out Pad state);
    [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential)]
    struct Pad { public uint packet,buttons,left,right; }
    Timer cutoff=new Timer{Interval=130};
    uint activePad=4;
    bool unavailable;
    void StopMotor(){
        cutoff.Stop();
        if(activePad<4){uint zero=0;try{XInputSetState(activePad,ref zero);}catch{} activePad=4;}
    }
    void Rumble(string cmd){
        if(unavailable||!ContainsFocus)return;
        var parts=cmd.Substring(7).Split(',');
        byte lo,hi;
        if(parts.Length!=2||!byte.TryParse(parts[0],out lo)||!byte.TryParse(parts[1],out hi))return;
        if(lo==0&&hi==0){StopMotor();return;}
        try{
            uint id=4;Pad state;
            for(uint i=0;i<4;i++)if(XInputGetState(i,out state)==0){if(id<4){StopMotor();return;}id=i;}
            if(id!=activePad)StopMotor();
            if(id==4)return;
            activePad=id;uint word=(uint)(lo*257)|((uint)(hi*257)<<16);
            XInputSetState(id,ref word);cutoff.Stop();cutoff.Start();
        }catch{unavailable=true;StopMotor();}
    }
    Timer startup = new Timer();
    void ShowFallback(string message){
        startup.Stop();status.Text=message;alternate.Visible=true;loading.Visible=true;loading.BringToFront();
    }
    void OpenBrowser(){
        try{System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(Path.Combine(game,"index.html")){UseShellExecute=true});Close();}
        catch(Exception ex){status.Text=ex.Message;}
    }
    GameWindow(){
        cutoff.Tick+=delegate{StopMotor();};Deactivate+=delegate{StopMotor();};FormClosing+=delegate{StopMotor();};
        game=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"game");
        Text="Ringko: Green Hell · v0.67 · 纽伯格林单人计时"; BackColor=Color.FromArgb(11,13,12);
        ClientSize=new Size(1366,768); MinimumSize=new Size(820,550);
        StartPosition=FormStartPosition.CenterScreen;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Controls.Add(view); view.Dock=DockStyle.Fill; view.DefaultBackgroundColor=BackColor;
        loading.BackColor=BackColor;loading.Dock=DockStyle.Fill;Controls.Add(loading);loading.BringToFront();
        status.Location=new Point(38,38);status.AutoSize=true;status.ForeColor=Color.White;status.Font=new Font("Microsoft YaHei UI",14);status.Text="RINGKO: GREEN HELL   /   正在启动图形引擎";
        alternate.Location=new Point(38,100);alternate.Size=new Size(260,46);alternate.Text="使用默认浏览器启动离线游戏";alternate.Visible=false;alternate.Click+=(s,e)=>OpenBrowser();
        loading.Controls.Add(status);loading.Controls.Add(alternate);
        startup.Interval=15000;startup.Tick+=(s,e)=>ShowFallback("图形引擎仍在加载，可继续等待或使用浏览器启动。");
        Shown+=async delegate{
            startup.Start();
            try{
                if(!File.Exists(Path.Combine(game,"index.html")))throw new FileNotFoundException("请将整个压缩包解压后启动。");
#if PREVIEW
                string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Ringko-Preview",typeof(GameWindow).Assembly.GetName().Version.ToString(2),"Profile");
#else
                string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Ringko","Profile");
#endif
                var options=new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required");
                var env=await CoreWebView2Environment.CreateAsync(null,profile,options);
                await view.EnsureCoreWebView2Async(env);
                var core=view.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled=false;
                core.Settings.AreBrowserAcceleratorKeysEnabled=false;
                core.Settings.IsStatusBarEnabled=false;
                core.Settings.IsZoomControlEnabled=false;
                core.Settings.AreDevToolsEnabled=false;
                core.SetVirtualHostNameToFolderMapping("ringko.local",game,CoreWebView2HostResourceAccessKind.DenyCors);
                core.NavigationStarting+=(s,e)=>{Uri u;if(!Uri.TryCreate(e.Uri,UriKind.Absolute,out u)||u.Scheme!="https"||u.Host!="ringko.local")e.Cancel=true;};
                core.NewWindowRequested+=(s,e)=>{e.Handled=true;};
                core.WebMessageReceived+=(s,e)=>{
                    if(!e.Source.StartsWith("https://ringko.local/",StringComparison.OrdinalIgnoreCase))return;
                    string command=e.TryGetWebMessageAsString();
                    if(command.StartsWith("rumble:"))Rumble(command);
                    if(command=="fullscreen")ToggleScreen();
                    if(command=="ready"){startup.Stop();loading.Visible=false;view.Focus();}
                    if(command=="graphics-error")ShowFallback("WebView2 未能初始化三维画面，可使用浏览器启动。");
                };
                core.ProcessFailed+=(s,e)=>{
                    if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.BrowserProcessExited || e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited)
                        ShowFallback("WebView2 渲染中断，可使用浏览器启动。");
                };
                core.NavigationCompleted+=(s,e)=>{
                    if(!e.IsSuccess)ShowFallback("未能加载本地页面。请检查解压目录，或使用浏览器启动。");
                };
                core.Navigate("https://ringko.local/index.html?v="+typeof(GameWindow).Assembly.GetName().Version);
            }catch(Exception ex){ShowFallback("WebView2 启动失败。\n"+ex.Message);}
        };
    }
    void ToggleScreen(){
        if(!fullscreen){oldStyle=FormBorderStyle;oldState=WindowState;WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;WindowState=FormWindowState.Maximized;}
        else{FormBorderStyle=oldStyle;WindowState=oldState;}fullscreen=!fullscreen;
    }
    [STAThread] static void Main(){Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);Application.Run(new GameWindow());}
}
