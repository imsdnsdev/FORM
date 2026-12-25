#if __has_include(<UIKit/UIKit.h>)
#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#else
#import "Interfaces.h"
typedef NSInteger UIStatusBarStyle;
#endif

static NSString *journalPath(void) {
    return [NSHomeDirectory() stringByAppendingPathComponent:@"Library/forma.json"];
}

@interface JournalBridge : NSObject<WKScriptMessageHandler> @end
@implementation JournalBridge
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message {
    if (!message.frameInfo.isMainFrame || ![message.body isKindOfClass:[NSString class]]) return;
    NSString *value=message.body;
    if ([message.name isEqualToString:@"external"]) {
        NSURL *url=[NSURL URLWithString:value];
        if ([url.scheme isEqualToString:@"https"] &&
            ([url.host isEqualToString:@"www.strengthlog.com"] || [url.host isEqualToString:@"www.mayoclinic.org"])) {
            [[UIApplication sharedApplication] openURL:url options:[NSDictionary new] completionHandler:nil];
        }
        return;
    }
    if (![value hasPrefix:@"{"]) return;
    BOOL exportFile = [message.name isEqualToString:@"exportJournal"];
    NSString *path = exportFile ? [NSHomeDirectory() stringByAppendingPathComponent:@"Documents/Forma-backup.json"] : journalPath();
    BOOL saved=[[value dataUsingEncoding:NSUTF8StringEncoding] writeToFile:path atomically:YES];
    if (exportFile || !saved) {
        NSString *script = saved ? @"notify('Копия сохранена. Файлы → На iPhone → Forma → Forma-backup.json')" : @"notify('Не удалось сохранить файл. Проверь свободное место.')";
        [message.webView evaluateJavaScript:script completionHandler:nil];
    }
}
@end

@interface FormaViewController : UIViewController<WKUIDelegate,WKNavigationDelegate>
@property(nonatomic,strong) WKWebView *web;
@end
@implementation FormaViewController
- (UIStatusBarStyle)preferredStatusBarStyle {return UIStatusBarStyleLightContent;}
- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor=[UIColor colorWithRed:0.063 green:0.067 blue:0.075 alpha:1];
    [self openJournal];
}
- (void)openJournal {
    [self.web removeFromSuperview];
    WKWebViewConfiguration *config=[WKWebViewConfiguration new];
    config.allowsInlineMediaPlayback=YES;
    config.mediaTypesRequiringUserActionForPlayback=0;
    WKUserContentController *content=[WKUserContentController new];
    JournalBridge *bridge=[JournalBridge new];
    [content addScriptMessageHandler:bridge name:@"saveJournal"];
    [content addScriptMessageHandler:bridge name:@"exportJournal"];
    [content addScriptMessageHandler:bridge name:@"external"];
    NSData *data=[NSData dataWithContentsOfFile:journalPath()];
    if (data) {
        NSString *base64=[data base64EncodedStringWithOptions:0];
        NSString *boot=[NSString stringWithFormat:@"window.formaStored = new TextDecoder().decode(Uint8Array.from(atob('%@'),v=>v.charCodeAt(0)));",base64];
        [content addUserScript:[[WKUserScript alloc] initWithSource:boot injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    }
    config.userContentController=content;
    WKWebView *web=[[WKWebView alloc] initWithFrame:self.view.bounds configuration:config];
    self.web=web;
    web.autoresizingMask=UIViewAutoresizingFlexibleWidth|UIViewAutoresizingFlexibleHeight;
    web.UIDelegate=self;
    web.navigationDelegate=self;
    web.scrollView.contentInsetAdjustmentBehavior=UIScrollViewContentInsetAdjustmentNever;
    web.scrollView.bounces=NO;
    web.opaque=NO;
    web.backgroundColor=self.view.backgroundColor;
    [self.view addSubview:web];
    NSURL *root=[[NSBundle mainBundle].resourceURL URLByAppendingPathComponent:@"www"];
    [web loadFileURL:[root URLByAppendingPathComponent:@"index.html"] allowingReadAccessToURL:root];
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView {
    if (webView==self.web) [self openJournal];
}
- (void)webView:(WKWebView *)webView runJavaScriptConfirmPanelWithMessage:(NSString *)message initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(BOOL))complete {
    if (self.presentedViewController) { complete(NO); return; }
    UIAlertController *dialog=[UIAlertController alertControllerWithTitle:@"Forma" message:message preferredStyle:UIAlertControllerStyleAlert];
    [dialog addAction:[UIAlertAction actionWithTitle:@"Отмена" style:UIAlertActionStyleCancel handler:^(UIAlertAction *action){ complete(NO); }]];
    [dialog addAction:[UIAlertAction actionWithTitle:@"Подтвердить" style:UIAlertActionStyleDefault handler:^(UIAlertAction *action){ complete(YES); }]];
    [self presentViewController:dialog animated:YES completion:nil];
}
@end

@interface FormaScene : UIResponder<UIWindowSceneDelegate>
@property(nonatomic,strong) UIWindow *window;
@end
@implementation FormaScene
- (void)scene:(UIScene *)scene willConnectToSession:(UISceneSession *)session options:(UISceneConnectionOptions *)options {
    self.window=[[UIWindow alloc] initWithWindowScene:(UIWindowScene *)scene];
    self.window.overrideUserInterfaceStyle=UIUserInterfaceStyleDark;
    self.window.rootViewController=[FormaViewController new];
    [self.window makeKeyAndVisible];
}
@end

@interface FormaApplication : UIResponder<UIApplicationDelegate> @end
@implementation FormaApplication
- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)options {return YES;}
@end

int main(int argc, char **argv){
    @autoreleasepool {return UIApplicationMain(argc,argv,nil,@"FormaApplication");}
}
