import type { Render } from './types.js';
import { renderToString } from 'vue/server-renderer';
import { app } from './app.js';
export const render: Render = (data) => renderToString(app(data));
