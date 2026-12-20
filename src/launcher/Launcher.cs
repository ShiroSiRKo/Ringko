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
[assembly: AssemblyVersion("0.41.0.0")]
class GameWindow : Form {
    WebView2 view = new WebView2();
    FormBorderStyle oldStyle;
    FormWindowState oldState;
    bool fullscreen;
    string game;
    Panel loading = new Panel();
    Label status = new Label();
    Button alternate = new Button();
    Timer startup = new Timer();
    void ShowFallback(string message){
        startup.Stop();status.Text=message;alternate.Visible=true;loading.BringToFront();
    }
    void OpenBrowser(){
        try{System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(Path.Combine(game,"index.html")){UseShellExecute=true});Close();}
        catch(Exception ex){status.Text=ex.Message;}
    }
    GameWindow(){
        game=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"game");
        Text="Ringko: Green Hell · 纽伯格林单人计时"; BackColor=Color.FromArgb(11,13,12);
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
                string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Ringko","Profile");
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
                    if(command=="fullscreen")ToggleScreen();
                    if(command=="ready"){startup.Stop();loading.Visible=false;view.Focus();}
                    if(command=="graphics-error")ShowFallback("WebView2 未能初始化三维画面，可使用浏览器启动。");
                };
                core.Navigate("https://ringko.local/index.html?v=gw88r4");
            }catch(Exception ex){ShowFallback("WebView2 启动失败。\n"+ex.Message);}
        };
    }
    void ToggleScreen(){
        if(!fullscreen){oldStyle=FormBorderStyle;oldState=WindowState;WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;WindowState=FormWindowState.Maximized;}
        else{FormBorderStyle=oldStyle;WindowState=oldState;}fullscreen=!fullscreen;
    }
    [STAThread] static void Main(){Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);Application.Run(new GameWindow());}
}
