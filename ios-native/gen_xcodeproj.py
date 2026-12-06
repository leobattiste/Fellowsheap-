import hashlib, os
root='Fellowsheap'
def uid(s): return hashlib.md5(s.encode()).hexdigest()[:24].upper()
swift=sorted(os.path.join(dp,f)[len(root)+1:] for dp,_,fs in os.walk(root) for f in fs if f.endswith('.swift'))
assets='Resources/Assets.xcassets'
P=uid('project');T=uid('target');MG=uid('maingroup');SG=uid('srcgroup');PG=uid('products');APP=uid('app')
SRC=uid('sources');RES=uid('resources');FW=uid('frameworks')
PCL=uid('pcl');TCL=uid('tcl');PD=uid('pdebug');PR=uid('prelease');TD=uid('tdebug');TR=uid('trelease')
PKG=uid('pkg');PKGP=uid('pkgprod');PKGBF=uid('pkgbf')
L=[]
a=L.append
a('// !$*UTF8*$!\n{\n\tarchiveVersion = 1;\n\tclasses = {\n\t};\n\tobjectVersion = 60;\n\tobjects = {\n')
a('/* PBXBuildFile */\n')
for f in swift: a(f'\t\t{uid("bf"+f)} = {{isa = PBXBuildFile; fileRef = {uid("fr"+f)}; }};\n')
a(f'\t\t{uid("bf"+assets)} = {{isa = PBXBuildFile; fileRef = {uid("fr"+assets)}; }};\n')
a(f'\t\t{PKGBF} = {{isa = PBXBuildFile; productRef = {PKGP}; }};\n')
a('/* PBXFileReference */\n')
for f in swift: a(f'\t\t{uid("fr"+f)} = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = "{f}"; sourceTree = "<group>"; }};\n')
a(f'\t\t{uid("fr"+assets)} = {{isa = PBXFileReference; lastKnownFileType = folder.assetcatalog; path = "{assets}"; sourceTree = "<group>"; }};\n')
a(f'\t\t{APP} = {{isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = Fellowsheap.app; sourceTree = BUILT_PRODUCTS_DIR; }};\n')
a(f'\t\t{FW} = {{isa = PBXFrameworksBuildPhase; buildActionMask = 2147483647; files = ({PKGBF}, ); runOnlyForDeploymentPostprocessing = 0; }};\n')
kids=','.join(uid("fr"+f) for f in swift)+','+uid("fr"+assets)
a(f'\t\t{MG} = {{isa = PBXGroup; children = ({SG}, {PG}, ); sourceTree = "<group>"; }};\n')
a(f'\t\t{SG} = {{isa = PBXGroup; children = ({kids}, ); path = Fellowsheap; sourceTree = "<group>"; }};\n')
a(f'\t\t{PG} = {{isa = PBXGroup; children = ({APP}, ); name = Products; sourceTree = "<group>"; }};\n')
a(f'''\t\t{T} = {{isa = PBXNativeTarget; buildConfigurationList = {TCL}; buildPhases = ({SRC}, {FW}, {RES}, ); buildRules = ( ); dependencies = ( ); name = Fellowsheap; packageProductDependencies = ({PKGP}, ); productName = Fellowsheap; productReference = {APP}; productType = "com.apple.product-type.application"; }};
\t\t{P} = {{isa = PBXProject; attributes = {{BuildIndependentTargetsInParallel = 1; LastSwiftUpdateCheck = 1600; LastUpgradeCheck = 1600; }}; buildConfigurationList = {PCL}; compatibilityVersion = "Xcode 14.0"; developmentRegion = en; hasScannedForEncodings = 0; knownRegions = (en, Base, ); mainGroup = {MG}; packageReferences = ({PKG}, ); productRefGroup = {PG}; projectDirPath = ""; projectRoot = ""; targets = ({T}, ); }};
\t\t{RES} = {{isa = PBXResourcesBuildPhase; buildActionMask = 2147483647; files = ({uid("bf"+assets)}, ); runOnlyForDeploymentPostprocessing = 0; }};
\t\t{SRC} = {{isa = PBXSourcesBuildPhase; buildActionMask = 2147483647; files = ({",".join(uid("bf"+f) for f in swift)}, ); runOnlyForDeploymentPostprocessing = 0; }};
''')
common='ALWAYS_SEARCH_USER_PATHS = NO; CLANG_ENABLE_MODULES = YES; CLANG_ENABLE_OBJC_ARC = YES; ENABLE_STRICT_OBJC_MSGSEND = YES; ENABLE_USER_SCRIPT_SANDBOXING = YES; GCC_C_LANGUAGE_STANDARD = gnu17; IPHONEOS_DEPLOYMENT_TARGET = 17.0; SDKROOT = iphoneos; SWIFT_VERSION = 5.0; LOCALIZATION_PREFERS_STRING_CATALOGS = YES;'
a(f'\t\t{PD} = {{isa = XCBuildConfiguration; buildSettings = {{{common} DEBUG_INFORMATION_FORMAT = dwarf; ENABLE_TESTABILITY = YES; GCC_OPTIMIZATION_LEVEL = 0; ONLY_ACTIVE_ARCH = YES; SWIFT_ACTIVE_COMPILATION_CONDITIONS = "DEBUG $(inherited)"; SWIFT_OPTIMIZATION_LEVEL = "-Onone"; }}; name = Debug; }};\n')
a(f'\t\t{PR} = {{isa = XCBuildConfiguration; buildSettings = {{{common} DEBUG_INFORMATION_FORMAT = "dwarf-with-dsym"; ENABLE_NS_ASSERTIONS = NO; SWIFT_COMPILATION_MODE = wholemodule; VALIDATE_PRODUCT = YES; }}; name = Release; }};\n')
tset='ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon; ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME = AccentColor; CODE_SIGN_STYLE = Automatic; CURRENT_PROJECT_VERSION = 1; GENERATE_INFOPLIST_FILE = YES; INFOPLIST_KEY_CFBundleDisplayName = Fellowsheap; INFOPLIST_KEY_UIApplicationSceneManifest_Generation = YES; INFOPLIST_KEY_UILaunchScreen_Generation = YES; INFOPLIST_KEY_UISupportedInterfaceOrientations_iPhone = UIInterfaceOrientationPortrait; INFOPLIST_KEY_UIUserInterfaceStyle = Light; LD_RUNPATH_SEARCH_PATHS = ("$(inherited)", "@executable_path/Frameworks", ); MARKETING_VERSION = 0.1.0; PRODUCT_BUNDLE_IDENTIFIER = com.fellowsheap.app; PRODUCT_NAME = "$(TARGET_NAME)"; SWIFT_EMIT_LOC_STRINGS = YES; TARGETED_DEVICE_FAMILY = 1;'
a(f'\t\t{TD} = {{isa = XCBuildConfiguration; buildSettings = {{{tset} }}; name = Debug; }};\n')
a(f'\t\t{TR} = {{isa = XCBuildConfiguration; buildSettings = {{{tset} }}; name = Release; }};\n')
a(f'\t\t{PCL} = {{isa = XCConfigurationList; buildConfigurations = ({PD}, {PR}, ); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; }};\n')
a(f'\t\t{TCL} = {{isa = XCConfigurationList; buildConfigurations = ({TD}, {TR}, ); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; }};\n')
a(f'\t\t{PKG} = {{isa = XCRemoteSwiftPackageReference; repositoryURL = "https://github.com/supabase/supabase-swift"; requirement = {{kind = upToNextMajorVersion; minimumVersion = 2.20.0; }}; }};\n')
a(f'\t\t{PKGP} = {{isa = XCSwiftPackageProductDependency; package = {PKG}; productName = Supabase; }};\n')
a(f'\t}};\n\trootObject = {P};\n}}\n')
os.makedirs('Fellowsheap.xcodeproj',exist_ok=True)
open('Fellowsheap.xcodeproj/project.pbxproj','w').write(''.join(L))
print(len(swift),'swift files')
