/**
 * Reanimated's Hermes worklet runtime referenced `Registration.h` / `chrome::*`
 * whenever HERMES_ENABLE_DEBUGGER was set. With prebuilt Hermes, the legacy
 * `RuntimeAdapter.h` may be absent — mirror React Native's guard here.
 */
const fs = require('fs');
const path = require('path');

const workletDir = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native-reanimated',
  'Common',
  'cpp',
  'worklets',
  'WorkletRuntime',
);

function run() {
  const hPath = path.join(workletDir, 'ReanimatedHermesRuntime.h');
  const cppPath = path.join(workletDir, 'ReanimatedHermesRuntime.cpp');
  if (!fs.existsSync(hPath) || !fs.existsSync(cppPath)) {
    return;
  }

  const origH = fs.readFileSync(hPath, 'utf8');
  const origC = fs.readFileSync(cppPath, 'utf8');
  if (
    origH.includes('REANIMATED_HERMES_LEGACY_CHROME') &&
    origC.includes('REANIMATED_HERMES_LEGACY_CHROME')
  ) {
    return;
  }

  if (!origH.includes('REANIMATED_HERMES_LEGACY_CHROME')) {
    let t = origH;
    t = t.replace(
      /#if HERMES_ENABLE_DEBUGGER\n#include <hermes\/inspector-modern\/chrome\/Registration.h>\n#endif \/\/ HERMES_ENABLE_DEBUGGER/,
      '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
        '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n' +
        '#include <hermes/inspector-modern/chrome/Registration.h>\n' +
        '#define REANIMATED_HERMES_LEGACY_CHROME 1\n' +
        '#endif',
    );
    t = t.replace(
      /#if HERMES_ENABLE_DEBUGGER\nusing namespace facebook::hermes::inspector_modern;\n#endif \/\/ HERMES_ENABLE_DEBUGGER/,
      '#ifdef REANIMATED_HERMES_LEGACY_CHROME\n' +
        'using namespace facebook::hermes::inspector_modern;\n' +
        '#endif',
    );
    t = t.replace(
      /#if HERMES_ENABLE_DEBUGGER\n  chrome::DebugSessionToken debugToken_;\n#endif \/\/ HERMES_ENABLE_DEBUGGER/,
      '#ifdef REANIMATED_HERMES_LEGACY_CHROME\n' +
        '  chrome::DebugSessionToken debugToken_;\n' +
        '#endif',
    );
    if (t === origH) {
      console.warn(
        '[apply-reanimated-legacy-chrome-patch] ReanimatedHermesRuntime.h: pattern mismatch (skip; wrong reanimated version?)',
      );
    } else {
      fs.writeFileSync(hPath, t, 'utf8');
      console.log(
        '[apply-reanimated-legacy-chrome-patch] updated ReanimatedHermesRuntime.h',
      );
    }
  }

  const curC = fs.readFileSync(cppPath, 'utf8');
  if (curC.includes('REANIMATED_HERMES_LEGACY_CHROME')) {
    return;
  }
  let u = curC;
  u = u.replace(
    /#if HERMES_ENABLE_DEBUGGER\nusing namespace facebook::hermes::inspector_modern;\n#endif \/\/ HERMES_ENABLE_DEBUGGER/,
    '#ifdef REANIMATED_HERMES_LEGACY_CHROME\n' +
      'using namespace facebook::hermes::inspector_modern;\n' +
      '#endif',
  );
  u = u.replace(
    /#if HERMES_ENABLE_DEBUGGER\n\nclass HermesExecutorRuntimeAdapter/,
    '#ifdef REANIMATED_HERMES_LEGACY_CHROME\n\nclass HermesExecutorRuntimeAdapter',
  );
  u = u.replace(
    /#endif \/\/ HERMES_ENABLE_DEBUGGER\n\nReanimatedHermesRuntime::/,
    '#endif\n\nReanimatedHermesRuntime::',
  );
  u = u.replace(
    /#if HERMES_ENABLE_DEBUGGER\n  auto adapter =\n/,
    '#ifdef REANIMATED_HERMES_LEGACY_CHROME\n  auto adapter =\n',
  );
  u = u.replace(
    /  jsQueue->quitSynchronous\(\);\n#endif \/\/ HERMES_ENABLE_DEBUGGER\n\n#ifndef NDEBUG/,
    '  jsQueue->quitSynchronous();\n#endif\n\n#ifndef NDEBUG',
  );
  u = u.replace(
    /#if HERMES_ENABLE_DEBUGGER\n  \/\/ We have to disable debugging before the runtime is destroyed.\n  chrome::disableDebugging\(debugToken_\);\n#endif \/\/ HERMES_ENABLE_DEBUGGER/,
    '#ifdef REANIMATED_HERMES_LEGACY_CHROME\n' +
      '  // We have to disable debugging before the runtime is destroyed.\n' +
      '  chrome::disableDebugging(debugToken_);\n' +
      '#endif',
  );
  if (u === curC) {
    console.warn(
      '[apply-reanimated-legacy-chrome-patch] ReanimatedHermesRuntime.cpp: pattern mismatch (skip; wrong reanimated version?)',
    );
  } else {
    fs.writeFileSync(cppPath, u, 'utf8');
    console.log(
      '[apply-reanimated-legacy-chrome-patch] updated ReanimatedHermesRuntime.cpp',
    );
  }
}

/**
 * 1) Dot-assign to `intrinsicContentSize` is invalid on UIView's readonly property.
 * 2) `-[RCTRootView setIntrinsicContentSize:]` is not always declared when
 *    `RCTRemoveLegacyArch` is set (empty RCTRootViewInternal). Declare a private category.
 */
function patchReaSwizzledUIManager() {
  const mm = path.join(
    __dirname,
    '..',
    'node_modules',
    'react-native-reanimated',
    'apple',
    'reanimated',
    'apple',
    'LayoutReanimation',
    'REASwizzledUIManager.mm',
  );
  if (!fs.existsSync(mm)) {
    return;
  }
  const orig = fs.readFileSync(mm, 'utf8');
  if (orig.includes('ReanimatedLayoutIntrinsic')) {
    const onlyDot = orig.replace(
      /rootView\.intrinsicContentSize = contentSize;/g,
      '[rootView setIntrinsicContentSize:contentSize];',
    );
    if (onlyDot !== orig) {
      fs.writeFileSync(mm, onlyDot, 'utf8');
      console.log(
        '[apply-reanimated-legacy-chrome-patch] REASwizzledUIManager.mm: dot -> setter only',
      );
    }
    return;
  }
  const catBlock =
    '// When RCT_REMOVE_LEGACY_ARCH is set, `RCTRootViewInternal.h` does not declare this API; the\n' +
    '// implementation may still exist on the legacy `RCTRootView` (see RCTRootView.m). Declaring\n' +
    '// the selector here fixes "no visible @interface" while keeping the UIManager layout hook.\n' +
    '@interface RCTRootView (ReanimatedLayoutIntrinsic)\n' +
    '- (void)setIntrinsicContentSize:(CGSize)size;\n' +
    '@end\n\n';
  const importRea = '#import <reanimated/apple/REAUtils.h>\n';
  let s = orig;
  if (s.includes(importRea) && !s.includes('ReanimatedLayoutIntrinsic')) {
    s = s.replace(importRea, importRea + '\n' + catBlock);
  }
  s = s.replace(
    /rootView\.intrinsicContentSize = contentSize;/g,
    '[rootView setIntrinsicContentSize:contentSize];',
  );
  if (s !== orig) {
    fs.writeFileSync(mm, s, 'utf8');
    console.log(
      '[apply-reanimated-legacy-chrome-patch] updated REASwizzledUIManager.mm (RCTRootView + setter)',
    );
  }
}

run();
patchReaSwizzledUIManager();
