import UIKit
import WebKit

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
 var window: UIWindow?
 func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
  let win = UIWindow(frame: UIScreen.main.bounds)
  win.rootViewController = AdminView()
  win.makeKeyAndVisible()
  window = win
  return true
 }
 func applicationWillResignActive(_ application: UIApplication) {
  let cover = UIView(frame: window?.bounds ?? .zero)
  cover.backgroundColor = .black
  cover.tag = 92811
  window?.addSubview(cover)
 }
 func applicationDidBecomeActive(_ application: UIApplication) { window?.viewWithTag(92811)?.removeFromSuperview() }
}
class AdminView: UIViewController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
 let start = URL(string:"https://peargram-admin.duckdns.org")!
 var web: WKWebView!
 override var preferredStatusBarStyle:UIStatusBarStyle { .lightContent }
 override func viewDidLoad(){
  super.viewDidLoad()
  view.backgroundColor = UIColor(red:0.08,green:0.10,blue:0.13,alpha:1)
  let config = WKWebViewConfiguration()
  config.allowsInlineMediaPlayback = true
  let src = try! String(contentsOf: Bundle.main.url(forResource:"mobile",withExtension:"js")!, encoding:.utf8)
  config.userContentController.addUserScript(WKUserScript(source:src,injectionTime:.atDocumentEnd,forMainFrameOnly:true))
  web = WKWebView(frame:.zero,configuration:config)
  web.navigationDelegate = self
  web.uiDelegate = self
  web.allowsBackForwardNavigationGestures = true
  web.scrollView.contentInsetAdjustmentBehavior = .never
  web.scrollView.delaysContentTouches = false
  web.scrollView.keyboardDismissMode = .onDrag
  web.isOpaque = false
  web.backgroundColor = view.backgroundColor
  let bar = UIStackView()
  bar.distribution = .fillEqually
  for (label,action) in [("Назад",#selector(back)),("Разделы",#selector(menu)),("Обновить",#selector(refresh))] {
   let btn = UIButton(type:.system)
   btn.setTitle(label,for:.normal)
   btn.tintColor = UIColor(red:0.74,green:0.97,blue:0.54,alpha:1)
   btn.titleLabel?.font = .systemFont(ofSize:15,weight:.semibold)
   btn.addTarget(self,action:action,for:.touchUpInside)
   bar.addArrangedSubview(btn)
  }
  let safe = view.safeAreaLayoutGuide
  web.translatesAutoresizingMaskIntoConstraints = false
  bar.translatesAutoresizingMaskIntoConstraints = false
  view.addSubview(web)
  view.addSubview(bar)
  NSLayoutConstraint.activate([
   web.topAnchor.constraint(equalTo:safe.topAnchor),web.leadingAnchor.constraint(equalTo:safe.leadingAnchor),web.trailingAnchor.constraint(equalTo:safe.trailingAnchor),
   web.bottomAnchor.constraint(equalTo:bar.topAnchor),bar.leadingAnchor.constraint(equalTo:safe.leadingAnchor),bar.trailingAnchor.constraint(equalTo:safe.trailingAnchor),
   bar.bottomAnchor.constraint(equalTo:safe.bottomAnchor),bar.heightAnchor.constraint(equalToConstant:54)])
  web.load(URLRequest(url:start))
 }
 @objc func menu(){
  web.evaluateJavaScript("if(window.pearPanel&&document.querySelector('.shell .workspace')){window.pearPanel();true}else{false}") { [weak self] value,_ in
   if value as? Bool != true {self?.note("Сначала войдите в панель")}
  }
 }
 @objc func back(){
  web.evaluateJavaScript("!!(window.pearBack&&window.pearBack())") { [weak self] value,_ in
   if value as? Bool != true { self?.web.goBack() }
  }
 }
 @objc func refresh(){
  if web.url == nil {web.load(URLRequest(url:start))} else {web.reload()}
 }
 func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
  if action.request.url?.absoluteString.hasPrefix("data:image/png;base64,") == true {decisionHandler(.download);return}
  guard let u = action.request.url, u.scheme == "https", u.host == start.host, (u.port ?? 443) == 443, u.user == nil, u.password == nil else { decisionHandler(.cancel);return }
  decisionHandler(action.shouldPerformDownload ? .download : .allow)
 }
 func note(_ text:String){
  if presentedViewController != nil {return}
  let a = UIAlertController(title:"PearGram Admin",message:text,preferredStyle:.alert)
  a.addAction(UIAlertAction(title:"OK",style:.default))
  present(a,animated:true)
 }
 func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){
  if (error as NSError).code != NSURLErrorCancelled { note("Нет соединения с панелью. Проверьте сеть и нажмите «Обновить».") }
 }
 func webView(_ webView: WKWebView,runJavaScriptConfirmPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping(Bool)->Void){
  guard presentedViewController == nil else {completionHandler(false);return}
  let a = UIAlertController(title:"PearGram Admin",message:message,preferredStyle:.alert)
  a.addAction(UIAlertAction(title:"Отмена",style:.cancel){_ in completionHandler(false)})
  a.addAction(UIAlertAction(title:"Подтвердить",style:.default){_ in completionHandler(true)})
  present(a,animated:true)
 }
 func webView(_ webView:WKWebView,runJavaScriptAlertPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping()->Void){
  guard presentedViewController == nil else {completionHandler();return}
  let a = UIAlertController(title:"PearGram Admin",message:message,preferredStyle:.alert)
  a.addAction(UIAlertAction(title:"OK",style:.default){_ in completionHandler()})
  present(a,animated:true)
 }
 func webViewWebContentProcessDidTerminate(_ webView:WKWebView){webView.reload()}
 var saved:[ObjectIdentifier:URL] = [:]
 func webView(_ webView:WKWebView,navigationAction:WKNavigationAction,didBecome download:WKDownload){download.delegate=self}
 func webView(_ webView:WKWebView,navigationResponse:WKNavigationResponse,didBecome download:WKDownload){download.delegate=self}
 func webView(_ webView:WKWebView,decidePolicyFor response:WKNavigationResponse,decisionHandler:@escaping(WKNavigationResponsePolicy)->Void){
  let attachment=(response.response as? HTTPURLResponse)?.value(forHTTPHeaderField:"Content-Disposition")?.lowercased().contains("attachment") ?? false
  decisionHandler(attachment || !response.canShowMIMEType ? .download : .allow)
 }
 func download(_ download:WKDownload,decideDestinationUsing response:URLResponse,suggestedFilename:String,completionHandler:@escaping(URL?)->Void){
  let dir=FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
  let leaf=(suggestedFilename as NSString).lastPathComponent
  guard !leaf.isEmpty,leaf != ".",leaf != "..",leaf != "/" else{completionHandler(nil);return}
  do{
   try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
   let file=dir.appendingPathComponent(leaf)
   saved[ObjectIdentifier(download)]=file
   completionHandler(file)
  }catch{completionHandler(nil)}
 }
 func downloadDidFinish(_ download:WKDownload){
  guard let file=saved.removeValue(forKey:ObjectIdentifier(download)) else{return}
  let sheet=UIActivityViewController(activityItems:[file],applicationActivities:nil)
  sheet.popoverPresentationController?.sourceView=view
  sheet.popoverPresentationController?.sourceRect=CGRect(x:view.bounds.midX,y:view.bounds.midY,width:1,height:1)
  sheet.completionWithItemsHandler={_,_,_,_ in try? FileManager.default.removeItem(at:file.deletingLastPathComponent())}
  present(sheet,animated:true)
 }
 func download(_ download:WKDownload,didFailWithError error:Error,resumeData:Data?){
  if let file=saved.removeValue(forKey:ObjectIdentifier(download)){try? FileManager.default.removeItem(at:file.deletingLastPathComponent())}
  note("Не удалось сохранить файл")
 }
}
