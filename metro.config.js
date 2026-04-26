const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const path = require('path');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const workspaceRoot = __dirname;
const config = {
  watchFolders: [
    path.resolve(workspaceRoot, 'apps'),
    path.resolve(workspaceRoot, 'packages'),
    path.resolve(workspaceRoot, 'modules'),
  ],
  resolver: {
    nodeModulesPaths: [path.resolve(workspaceRoot, 'node_modules')],
    unstable_enableSymlinks: true,
    // iOS/Android: force one Reanimated copy (avoids worklet/ABI issues in monorepos with symlinks)
    extraNodeModules: {
      'react-native-reanimated': path.resolve(
        workspaceRoot,
        'node_modules/react-native-reanimated',
      ),
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
