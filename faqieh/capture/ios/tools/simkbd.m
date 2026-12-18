// Connects or disconnects a simulator device's hardware keyboard (what Simulator.app's I/O › Keyboard menu does).
// usage: simkbd <udid> <0|1>   (0: the on-screen keyboard shows when a field is focused)
#import <Foundation/Foundation.h>
#import <dlfcn.h>
#import <objc/message.h>
#import <objc/runtime.h>
int main(int argc, char **argv) {
  @autoreleasepool {
    if (!dlopen("/Library/Developer/PrivateFrameworks/CoreSimulator.framework/CoreSimulator", RTLD_NOW)) { printf("no CoreSimulator\n"); return 1; }
    NSError *err = nil;
    id ctx = ((id(*)(id, SEL, id, NSError **))objc_msgSend)(NSClassFromString(@"SimServiceContext"), NSSelectorFromString(@"sharedServiceContextForDeveloperDir:error:"), @"/Applications/Xcode.app/Contents/Developer", &err);
    id set = ((id(*)(id, SEL, NSError **))objc_msgSend)(ctx, NSSelectorFromString(@"defaultDeviceSetWithError:"), &err);
    NSDictionary *devices = ((id(*)(id, SEL))objc_msgSend)(set, NSSelectorFromString(@"devicesByUDID"));
    id dev = devices[[[NSUUID alloc] initWithUUIDString:[NSString stringWithUTF8String:argv[1]]]];
    if (!dev) { printf("no device\n"); return 1; }
    unsigned int n = 0; Method *ms = class_copyMethodList(object_getClass(dev), &n);
    for (unsigned int i = 0; i < n; i++) { const char *s = sel_getName(method_getName(ms[i])); if (strcasestr(s, "keyboard")) printf("method %s\n", s); }
    SEL sel = NSSelectorFromString(@"setHardwareKeyboardEnabled:keyboardType:error:");
    if (![dev respondsToSelector:sel]) { printf("no setter\n"); return 1; }
    BOOL ok = ((BOOL(*)(id, SEL, BOOL, unsigned char, NSError **))objc_msgSend)(dev, sel, atoi(argv[2]) != 0, 0, &err);
    printf("ok=%d %s\n", ok, err ? err.description.UTF8String : "");
  }
  return 0;
}
