// api-gateway/src/utils/http.js
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
module.exports = { fetch };
