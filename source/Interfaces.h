// Minimal public API declarations for ARM64. Xcode builds use the system headers.
typedef signed long NSInteger;
typedef unsigned long NSUInteger;
typedef _Bool BOOL;
typedef double CGFloat;
typedef struct CGPoint { CGFloat x,y; } CGPoint;
typedef struct CGSize { CGFloat width,height; } CGSize;
typedef struct CGRect { CGPoint origin; CGSize size; } CGRect;
#define nil ((id)0)
#define YES ((BOOL)1)
#define NO ((BOOL)0)
#define CGRectZero ((CGRect){0})
#define UIViewAutoresizingFlexibleWidth 2
#define UIViewAutoresizingFlexibleHeight 16
#define WKUserScriptInjectionTimeAtDocumentStart 0
#define UIAlertControllerStyleAlert 1
#define UIAlertActionStyleDefault 0
#define UIAlertActionStyleCancel 1
#define UIStatusBarStyleLightContent 1
#define UIUserInterfaceStyleDark 2
#define NSUTF8StringEncoding 4
#define UIScrollViewContentInsetAdjustmentNever 2
@class NSString, NSData, NSURL, NSDictionary, NSBundle, NSError, UIApplication, UIWindowScene, UIScene, UISceneSession, UISceneConnectionOptions, WKWebView, WKNavigation, WKFrameInfo, WKScriptMessage, WKUserContentController, WKUserScript, UIAlertAction, UIColor;
__attribute__((objc_root_class))
@interface NSObject
+ (instancetype)alloc;
+ (instancetype)new;
+ (Class)class;
- (instancetype)init;
- (BOOL)isKindOfClass:(Class)cls;
@end
@interface NSString : NSObject
+ (instancetype)stringWithFormat:(NSString *)format, ...;
- (BOOL)isEqualToString:(NSString *)other;
- (BOOL)hasPrefix:(NSString *)prefix;
- (NSString *)stringByAppendingPathComponent:(NSString *)component;
- (NSData *)dataUsingEncoding:(NSUInteger)encoding;
@end
@interface NSData : NSObject
+ (NSData *)dataWithContentsOfFile:(NSString *)path;
- (NSString *)base64EncodedStringWithOptions:(NSUInteger)options;
- (BOOL)writeToFile:(NSString *)path atomically:(BOOL)atomic;
@end
@interface NSURL : NSObject
+ (instancetype)URLWithString:(NSString *)str;
+ (instancetype)fileURLWithPath:(NSString *)path;
- (NSURL *)URLByAppendingPathComponent:(NSString *)name;
@property(readonly) NSString *host;
@property(readonly) NSString *scheme;
@property(readonly) NSString *path;
@end
@interface NSBundle : NSObject
+ (NSBundle *)mainBundle;
@property(readonly) NSURL *resourceURL;
@end
@interface NSDictionary : NSObject
+ (instancetype)dictionaryWithObjects:(const id [])objects forKeys:(const id [])keys count:(NSUInteger)count;
@end
@interface UIColor : NSObject
+ (instancetype)colorWithRed:(CGFloat)r green:(CGFloat)g blue:(CGFloat)b alpha:(CGFloat)a;
@end
@interface UIView : NSObject
- (instancetype)initWithFrame:(CGRect)frame;
- (void)removeFromSuperview;
- (void)addSubview:(UIView *)view;
@property CGRect frame;
@property CGRect bounds;
@property NSUInteger autoresizingMask;
@property BOOL opaque;
@property(strong) UIColor *backgroundColor;
@property NSInteger overrideUserInterfaceStyle;
@end
@interface UIViewController : NSObject
@property(strong) UIView *view;
@property(readonly) UIViewController *presentedViewController;
- (void)viewDidLoad;
- (void)presentViewController:(UIViewController *)controller animated:(BOOL)animated completion:(void (^)(void))callback;
@end
@interface UIScrollView : UIView
@property NSInteger contentInsetAdjustmentBehavior;
@property BOOL bounces;
@end
@interface UIWindow : UIView
- (instancetype)initWithWindowScene:(UIWindowScene *)scene;
@property(strong) UIViewController *rootViewController;
- (void)makeKeyAndVisible;
@end
@interface UIResponder : NSObject @end
@interface UIScene : UIResponder @end
@interface UIWindowScene : UIScene @end
@interface UIApplication : UIResponder
+ (instancetype)sharedApplication;
- (void)openURL:(NSURL *)url options:(NSDictionary *)options completionHandler:(void (^)(BOOL))completion;
@end
@interface UIAlertController : UIViewController
+ (instancetype)alertControllerWithTitle:(NSString *)title message:(NSString *)message preferredStyle:(NSInteger)style;
- (void)addAction:(UIAlertAction *)action;
@end
@interface UIAlertAction : NSObject
+ (instancetype)actionWithTitle:(NSString *)title style:(NSInteger)style handler:(void (^)(UIAlertAction *))handler;
@end
@protocol UIApplicationDelegate @end
@protocol UIWindowSceneDelegate @end
@protocol WKScriptMessageHandler @end
@protocol WKNavigationDelegate @end
@protocol WKUIDelegate @end
@interface WKUserScript : NSObject
- (instancetype)initWithSource:(NSString *)source injectionTime:(NSInteger)time forMainFrameOnly:(BOOL)main;
@end
@interface WKFrameInfo : NSObject
@property(readonly,getter=isMainFrame) BOOL mainFrame;
@end
@interface WKScriptMessage : NSObject
@property(readonly,weak) WKWebView *webView;
@property(readonly) NSString *name;
@property(readonly) id body;
@property(readonly) WKFrameInfo *frameInfo;
@end
@interface WKUserContentController : NSObject
- (void)addUserScript:(WKUserScript *)script;
- (void)addScriptMessageHandler:(id<WKScriptMessageHandler>)handler name:(NSString *)name;
- (void)removeScriptMessageHandlerForName:(NSString *)name;
@end
@interface WKWebViewConfiguration : NSObject
@property(strong) WKUserContentController *userContentController;
@property BOOL allowsInlineMediaPlayback;
@property NSUInteger mediaTypesRequiringUserActionForPlayback;
@end
@interface WKWebView : UIView
- (instancetype)initWithFrame:(CGRect)frame configuration:(WKWebViewConfiguration *)config;
@property(weak) id<WKUIDelegate> UIDelegate;
@property(weak) id<WKNavigationDelegate> navigationDelegate;
@property(readonly) UIScrollView *scrollView;
- (WKNavigation *)loadFileURL:(NSURL *)url allowingReadAccessToURL:(NSURL *)dir;
- (void)evaluateJavaScript:(NSString *)script completionHandler:(void (^)(id,NSError *))handler;
@end
extern NSString *NSHomeDirectory(void);
extern int UIApplicationMain(int argc,char **argv,NSString *principalClassName,NSString *delegateClassName);
