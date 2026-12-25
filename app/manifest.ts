import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name:'My Medical School',
    short_name:'My Medical School',
    start_url:'/',
    scope:'/',
    display:'standalone',
    theme_color:'#123d40',
    background_color:'#f4f8f7',
    icons:[
      {src:'/saint-alice-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
      {src:'/saint-alice-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
    ],
  };
}
