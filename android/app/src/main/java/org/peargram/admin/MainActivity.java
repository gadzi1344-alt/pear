package org.peargram.admin;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;

public final class MainActivity extends Activity {
 static final String HOST="peargram-admin.duckdns.org", URL="https://"+HOST;
 WebView web;
 ValueCallback<Uri[]> pending;
 String script;
 boolean ok(Uri u){
  return u!=null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()) &&
    (u.getPort()==-1||u.getPort()==443) && u.getUserInfo()==null;
 }
 int dp(int x){return Math.round(getResources().getDisplayMetrics().density*x);}
 void add(LinearLayout bar,String t,Runnable action){
  Button b=new Button(this);b.setText(t);b.setTextSize(15);b.setAllCaps(false);
  b.setBackgroundColor(0xff141922);b.setTextColor(0xffbef789);b.setPadding(0,0,0,0);
  b.setOnClickListener(v->action.run());bar.addView(b,new LinearLayout.LayoutParams(0,dp(54),1));
 }
 public void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);
  layout.setBackgroundColor(0xff141922);
  if(Build.VERSION.SDK_INT>=35)layout.setOnApplyWindowInsetsListener((v,insets)->{
    android.graphics.Insets a=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(a.left,a.top,a.right,a.bottom);return WindowInsets.CONSUMED;
  });
  web=new WebView(this);web.setBackgroundColor(0xff11151b);
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);
  web.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.getSettings().setBuiltInZoomControls(true);web.getSettings().setDisplayZoomControls(false);
  CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
  try(BufferedReader r=new BufferedReader(new InputStreamReader(getAssets().open("mobile.js"),"UTF-8"))){
   StringBuilder b=new StringBuilder();String s;while((s=r.readLine())!=null)b.append(s).append('\n');script=b.toString();
  }catch(IOException e){throw new IllegalStateException(e);}
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){if(r.isForMainFrame()&&png(r.getUrl().toString())){download(r.getUrl().toString(),"image/png","");return true;}return !ok(r.getUrl());}
   public void onPageFinished(WebView w,String addr){if(ok(Uri.parse(addr)))w.evaluateJavascript(script,null);}
   public void onReceivedError(WebView w, WebResourceRequest r, WebResourceError er){
    if(r.isForMainFrame())toast("Нет соединения с панелью. Проверьте сеть и нажмите «Обновить».");
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(pending!=null)pending.onReceiveValue(null);pending=cb;
    Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
    i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,p.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
    try{startActivityForResult(i,41);}catch(ActivityNotFoundException e){pending.onReceiveValue(null);pending=null;}
    return true;
   }
  });
  web.setDownloadListener((u,a,d,m,l)->download(u,m,d));
  layout.addView(web,new LinearLayout.LayoutParams(-1,0,1));
  LinearLayout bar=new LinearLayout(this);
  add(bar,"Назад",this::onBackPressed);
  add(bar,"Разделы",()->web.evaluateJavascript("if(window.pearPanel&&document.querySelector('.shell .workspace')){window.pearPanel();true}else{false}",v->{if(!"true".equals(v))toast("Сначала войдите в панель");}));
  add(bar,"Обновить",()->{if(web.getUrl()==null||!ok(Uri.parse(web.getUrl())))web.loadUrl(URL);else web.reload();});
  layout.addView(bar);setContentView(layout);web.loadUrl(URL);
 }
 void toast(String text){Toast.makeText(this,text,Toast.LENGTH_SHORT).show();}
 protected void onActivityResult(int req,int result,Intent data){
  super.onActivityResult(req,result,data);
  if(req==42){saveFile(result==RESULT_OK&&data!=null?data.getData():null);return;}
  if(req!=41||pending==null)return;
  ArrayList<Uri> a=new ArrayList<>();
  if(result==RESULT_OK&&data!=null){
   ClipData clip=data.getClipData();
   if(clip!=null)for(int n=0;n<clip.getItemCount();n++)a.add(clip.getItemAt(n).getUri());
   else a.add(data.getData());
  }
  a.removeIf(u->u==null||!"content".equals(u.getScheme()));
  pending.onReceiveValue(a.isEmpty()?null:a.toArray(new Uri[0]));pending=null;
 }
 public void onBackPressed(){web.evaluateJavascript("!!(window.pearBack&&window.pearBack())",v->{
  if(!"true".equals(v)){if(web.canGoBack())web.goBack();else moveTaskToBack(true);}
 });}
 protected void onPause(){web.onPause();web.pauseTimers();super.onPause();}
 protected void onResume(){super.onResume();web.resumeTimers();web.onResume();}
 protected void onDestroy(){if(pending!=null)pending.onReceiveValue(null);web.destroy();super.onDestroy();}
 String source, cookie;
 boolean png(String url){return url.startsWith("data:image/png;base64,")&&url.length()<8000000;}
 void download(String url,String mime,String disposition){
  if(source!=null||(!png(url)&&!ok(Uri.parse(url)))){toast("Этот файл не поддерживается");return;}
  source=url;
  cookie=png(url)?null:CookieManager.getInstance().getCookie(url);
  String filename=png(url)?"PearGram-QR.png":URLUtil.guessFileName(url,disposition,mime);
  Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
   .setType(png(url)?"image/png":(mime==null?"application/octet-stream":mime)).putExtra(Intent.EXTRA_TITLE,filename);
  try{startActivityForResult(intent,42);}catch(ActivityNotFoundException e){source=null;cookie=null;toast("Нет приложения для сохранения");}
 }
 void saveFile(Uri dest){
  String u=source,c=cookie;source=null;cookie=null;
  if(u==null||dest==null||!"content".equals(dest.getScheme()))return;
  new Thread(()->{
   javax.net.ssl.HttpsURLConnection h=null;
   try{
    InputStream data;
    if(png(u))data=new ByteArrayInputStream(android.util.Base64.decode(u.substring(u.indexOf(',')+1),android.util.Base64.DEFAULT));
    else{
     java.net.URL remote=new java.net.URL(u);
     if(!HOST.equals(remote.getHost())||!ok(Uri.parse(u)))throw new IOException();
     h=(javax.net.ssl.HttpsURLConnection)remote.openConnection();
     h.setInstanceFollowRedirects(false);h.setConnectTimeout(15000);h.setReadTimeout(30000);
     if(c!=null)h.setRequestProperty("Cookie",c);
     if(h.getResponseCode()!=200)throw new IOException();
     data=h.getInputStream();
    }
    try(InputStream in=data;OutputStream out=getContentResolver().openOutputStream(dest)){
     if(out==null)throw new IOException();
     byte[] buf=new byte[32768];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);
    }
    runOnUiThread(()->toast("Файл сохранён"));
   }catch(Exception e){runOnUiThread(()->toast("Не удалось сохранить файл"));}
   finally{if(h!=null)h.disconnect();}
  }).start();
 }
}
