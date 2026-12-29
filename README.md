# Inspection Report (offline)

    npm install
    npm run build
    npm run preview   # try it at http://localhost:4173

Deploy the `dist/` folder to an https host (Netlify, Vercel). Open it once with internet, then it
works offline. Reports and photos are saved in the browser (IndexedDB); clearing site data deletes them.
