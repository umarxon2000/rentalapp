module.exports = function (api) {
  api.cache(true);
  return {
    // NativeWind v4: babel-preset-expo ga jsxImportSource beriladi,
    // keyin nativewind/babel preseti qo'shiladi.
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  };
};
