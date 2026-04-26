// Reanimated Babel plugin must be listed last.
// See https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/installation
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [require('react-native-reanimated/plugin')],
};
