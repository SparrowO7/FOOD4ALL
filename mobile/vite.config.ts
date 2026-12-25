import {defineConfig} from 'vite';
// Dev server only: don't watch the Android build folders. On Windows a watched folder can't be renamed, and that stopped the APK build.
export default defineConfig({css:{postcss:{plugins:[]}},server:{watch:{ignored:['**/.tools/**','**/android/**']}}});
