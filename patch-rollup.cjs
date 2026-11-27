const fs = require('fs');
const filePath = 'node_modules/rollup/dist/native.js';
if (fs.existsSync(filePath)) {
  let content = fs.readFileSync(filePath, 'utf8');
  content = content.replace(
    /let nativeModule;[\s\S]*?require\('@rollup\/wasm-node'\);[\s\S]*?\}/,
    `let nativeModule;\ntry {\n  nativeModule = requireWithFriendlyError(existsSync(path.join(__dirname, localName)) ? localName : \`@rollup/rollup-\${packageBase}\`);\n} catch (e) {\n  nativeModule = require('@rollup/wasm-node/dist/native.js');\n}`
  );
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Updated rollup native.js with @rollup/wasm-node/dist/native.js');
}
