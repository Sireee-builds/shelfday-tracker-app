// Turns the app's TypeScript into plain JavaScript by erasing type annotations.
// amaro is the type stripper Node.js itself uses. It replaces each annotation with spaces,
// so line and column positions stay the same and no other code changes. Type checking
// is a separate step (`npm run typecheck`).
const {transformSync}=require('amaro');
module.exports=source=>transformSync(source,{mode:'strip-only'}).code;
