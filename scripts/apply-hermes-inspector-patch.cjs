/**
 * Guards Hermes legacy `hermes/inspector/RuntimeAdapter.h` includes for prebuilt engines.
 * RN 0.80 uses `#ifdef HERMES_ENABLE_DEBUGGER`; newer uses `HERMES_V1` — both are handled.
 */
const fs = require('fs');
const path = require('path');

const RN_ROOT = path.join(__dirname, '..', 'node_modules', 'react-native');
const HERMES_CHROME = path.join(
  RN_ROOT,
  'ReactCommon',
  'hermes',
  'inspector-modern',
  'chrome',
);

const GUARD = '__has_include(<hermes/inspector/RuntimeAdapter.h>)';

function writeIfChanged(absPath, next) {
  const orig = fs.readFileSync(absPath, 'utf8');
  if (next !== orig) {
    fs.writeFileSync(absPath, next, 'utf8');
    console.log(
      `[apply-hermes-inspector-patch] updated ${path.relative(RN_ROOT, absPath)}`,
    );
  }
}

function run() {
  for (const name of ['Registration.h', 'ConnectionDemux.h']) {
    const p = path.join(HERMES_CHROME, name);
    if (!fs.existsSync(p)) {
      continue;
    }
    let s = fs.readFileSync(p, 'utf8');
    if (s.includes(GUARD)) {
      continue;
    }
    s = s.replace(
      /#if defined\(HERMES_ENABLE_DEBUGGER\) && !defined\(HERMES_V1_ENABLED\)\s*\n/gm,
      '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
        '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n',
    );
    s = s.replace(
      /#ifdef HERMES_ENABLE_DEBUGGER\n\n#include <memory>/,
      '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
        '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n\n' +
        '#include <memory>',
    );
    writeIfChanged(p, s);
  }

  const demuxCpp = path.join(HERMES_CHROME, 'ConnectionDemux.cpp');
  if (fs.existsSync(demuxCpp)) {
    let s = fs.readFileSync(demuxCpp, 'utf8');
    if (!s.includes(GUARD)) {
      s = s.replace(
        /#if defined\(HERMES_ENABLE_DEBUGGER\) && !defined\(HERMES_V1_ENABLED\)\s*\n\n#include <hermes\/inspector\/RuntimeAdapter\.h>/,
        '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
          '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n\n' +
          '#include <hermes/inspector/RuntimeAdapter.h>',
      );
      s = s.replace(
        /#ifdef HERMES_ENABLE_DEBUGGER\n\n#include <hermes\/inspector\/RuntimeAdapter\.h>/,
        '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
          '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n\n' +
          '#include <hermes/inspector/RuntimeAdapter.h>',
      );
      s = s.replace(/#endif \/\/ HERMES_ENABLE_DEBUGGER\s*$/m, '#endif');
      s = s.replace(
        /#endif \/\/ defined\(HERMES_ENABLE_DEBUGGER\) && !defined\(HERMES_V1_ENABLED\)\s*$/m,
        '#endif',
      );
      writeIfChanged(demuxCpp, s);
    }
  }

  const hermesInstance = path.join(
    RN_ROOT,
    'ReactCommon',
    'react',
    'runtime',
    'hermes',
    'HermesInstance.cpp',
  );
  if (fs.existsSync(hermesInstance)) {
    let s = fs.readFileSync(hermesInstance, 'utf8');
    if (!s.includes(GUARD)) {
      s = s.replace(
        /#ifndef HERMES_V1_ENABLED\n#include <hermes\/inspector\/RuntimeAdapter\.h>\n#endif/,
        '#if !defined(HERMES_V1_ENABLED) && __has_include(<hermes/inspector/RuntimeAdapter.h>)\n' +
          '#include <hermes/inspector/RuntimeAdapter.h>\n' +
          '#endif',
      );
      s = s.replace(
        /#if defined\(HERMES_ENABLE_DEBUGGER\) && !defined\(HERMES_V1_ENABLED\)\s*\n/g,
        '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
          '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n',
      );
      s = s.replace(
        /#endif \/\/ defined\(HERMES_ENABLE_DEBUGGER\) && !defined\(HERMES_V1_ENABLED\)/g,
        '#endif // legacy',
      );
      s = s.replace(
        /#ifdef HERMES_ENABLE_DEBUGGER\n#include <hermes\/inspector-modern\/chrome\/Registration.h>\n#include <hermes\/inspector\/RuntimeAdapter.h>\n#include <jsi\/decorator.h>\n#endif/,
        '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
          '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n' +
          '#include <hermes/inspector-modern/chrome/Registration.h>\n' +
          '#include <hermes/inspector/RuntimeAdapter.h>\n' +
          '#include <jsi/decorator.h>\n' +
          '#endif',
      );
      s = s.replace(
        /#ifdef HERMES_ENABLE_DEBUGGER\n\n\/\/ Wrapper that strongly retains/m,
        '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
          '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n\n' +
          '// Wrapper that strongly retains',
      );
      s = s.replace(
        /#ifdef HERMES_ENABLE_DEBUGGER\n  auto& inspectorFlags/m,
        '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
          '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n' +
          '  auto& inspectorFlags',
      );
      writeIfChanged(hermesInstance, s);
    }
  }

  const hef = path.join(
    RN_ROOT,
    'ReactCommon',
    'hermes',
    'executor',
    'HermesExecutorFactory.cpp',
  );
  if (fs.existsSync(hef)) {
    let s = fs.readFileSync(hef, 'utf8');
    if (!s.includes(GUARD)) {
      s = s.replace(
        /#include <hermes\/inspector-modern\/chrome\/HermesRuntimeTargetDelegate.h>\n#include <hermes\/inspector-modern\/chrome\/Registration.h>\n#include <hermes\/inspector\/RuntimeAdapter.h>/,
        '#include <hermes/inspector-modern/chrome/HermesRuntimeTargetDelegate.h>\n' +
          '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
          '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n' +
          '#include <hermes/inspector-modern/chrome/Registration.h>\n' +
          '#include <hermes/inspector/RuntimeAdapter.h>\n' +
          '#endif',
      );
      s = s.replace(
        /#if defined\(HERMES_ENABLE_DEBUGGER\) && !defined\(HERMES_V1_ENABLED\)\s*\n/g,
        '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
          '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n',
      );
      s = s.replace(
        /#ifdef HERMES_ENABLE_DEBUGGER\n\nclass HermesExecutorRuntimeAdapter/m,
        '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
          '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n\n' +
          'class HermesExecutorRuntimeAdapter',
      );
      s = s.replace(
        /#ifdef HERMES_ENABLE_DEBUGGER\n    enableDebugger_ = enableDebugger;/m,
        '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
          '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n' +
          '    enableDebugger_ = enableDebugger;',
      );
      s = s.replace(
        /#ifdef HERMES_ENABLE_DEBUGGER\n    if \(enableDebugger_\) \{/m,
        '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
          '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n' +
          '    if (enableDebugger_) {',
      );
      s = s.replace(
        /#ifdef HERMES_ENABLE_DEBUGGER\n  bool enableDebugger_;/m,
        '#if defined(HERMES_ENABLE_DEBUGGER) && !defined(HERMES_V1_ENABLED) && \\\n' +
          '    __has_include(<hermes/inspector/RuntimeAdapter.h>)\n' +
          '  bool enableDebugger_;',
      );
      s = s.replace(
        /#endif \/\/ HERMES_ENABLE_DEBUGGER\n\nstruct ReentrancyCheck/m,
        '#endif\n\nstruct ReentrancyCheck',
      );
      s = s.replace(
        /#endif \/\/ HERMES_ENABLE_DEBUGGER\n  }\n\n  ~DecoratedRuntime/m,
        '#endif\n  }\n\n  ~DecoratedRuntime',
      );
      s = s.replace(
        /#endif \/\/ HERMES_ENABLE_DEBUGGER\n  }\n\n private:/m,
        '#endif\n  }\n\n private:',
      );
      s = s.replace(
        /#endif \/\/ HERMES_ENABLE_DEBUGGER\n\};\n\n\} \/\/ namespace/m,
        '#endif\n};\n\n} // namespace',
      );
      s = s.replace(
        /#endif \/\/ defined\(HERMES_ENABLE_DEBUGGER\) && !defined\(HERMES_V1_ENABLED\)/g,
        '#endif',
      );
      writeIfChanged(hef, s);
    }
  }
}

run();
