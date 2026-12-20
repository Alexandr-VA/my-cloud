const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = (env, argv) => {
  const isProd = argv.mode === 'production';

  return {
    entry: './src/index.jsx',
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: isProd ? 'static/js/[name].[contenthash].js' : 'static/js/[name].js',
      publicPath: '/',
      clean: true,
    },
    resolve: {
      extensions: ['.js', '.jsx'],
    },
    module: {
      rules: [
        {
          test: /\.jsx?$/,
          exclude: /node_modules/,
          use: 'babel-loader',
        },
        {
          test: /\.css$/,
          use: [
            'style-loader',
            {
              loader: 'css-loader',
              options: {
                // Отключаем проверку url() на этапе сборки.
                // Это позволяет использовать абсолютные пути к картинкам
                // из папки public/images (например, url('/images/welcome-bg.jpg')).
                url: false,
              },
            },
          ],
        },
      ],
    },
    plugins: [
      new HtmlWebpackPlugin({
        template: './public/index.html',
      }),
    ],
    devServer: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: 'all',
      historyApiFallback: true,
      hot: true,
      proxy: [
        {
          context: ['/api', '/admin', '/static', '/media'],
          target: 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
      ],
    },
    devtool: isProd ? false : 'source-map',
  };
};