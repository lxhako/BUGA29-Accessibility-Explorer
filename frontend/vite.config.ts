import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({plugins:[react(),tailwindcss()],base:'/react-ui/',server:{port:5173,strictPort:true,proxy:{'/api':{target:'http://127.0.0.1:8000',changeOrigin:true},'/legacy':{target:'http://127.0.0.1:8000'},'/castle-plan':{target:'http://127.0.0.1:8000'},'/assets':{target:'http://127.0.0.1:8000'}}}});
