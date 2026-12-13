import { app } from './app.js';
import { pageData } from './validate.js';
const root = document.querySelector('#app');
const payload = document.querySelector('#data')?.textContent;
if (!root || !payload) throw Error('Missing page data');
app(pageData(JSON.parse(payload)), root.hasChildNodes()).mount(root);
