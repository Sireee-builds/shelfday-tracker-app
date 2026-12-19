// Fails if any platform carries a different version from package.json.
// Bump the version in every listed file together, then run `npm test`.
const fs=require('fs'),version=require('./package.json').version;
const checks=[
 ['Shelfday.cs',new RegExp(`AssemblyVersion\\("${version.replace(/\./g,'\\.')}\\.0"\\)`)],
 ['index.html',new RegExp(`<small>${version.replace(/\./g,'\\.')}</small>`)],
 ['android/app/build.gradle',new RegExp(`versionName "${version.replace(/\./g,'\\.')}"`)],
 ['ios/App/App.xcodeproj/project.pbxproj',new RegExp(`MARKETING_VERSION = ${version.replace(/\./g,'\\.')};`)]
];
const bad=checks.filter(([f,re])=>!re.test(fs.readFileSync(f,'utf8'))).map(([f])=>f);
const pbx=fs.readFileSync('ios/App/App.xcodeproj/project.pbxproj','utf8');
const builds=new Set([...pbx.matchAll(/CURRENT_PROJECT_VERSION = (\d+);/g)].map(m=>m[1]));
const code=fs.readFileSync('android/app/build.gradle','utf8').match(/versionCode (\d+)/)[1];
if(new Set([...pbx.matchAll(/MARKETING_VERSION = ([^;]+);/g)].map(m=>m[1])).size!==1)bad.push('iOS MARKETING_VERSION differs between configurations');
if(builds.size!==1)bad.push('iOS CURRENT_PROJECT_VERSION differs between configurations');
if(bad.length)throw Error('Version '+version+' is missing in: '+bad.join(', '));
const appId=JSON.parse(fs.readFileSync('capacitor.config.json','utf8')).appId;
const idFiles={'android/app/build.gradle':`applicationId "${appId}"`,'android/app/src/main/res/values/strings.xml':`<string name="package_name">${appId}</string>`,'ios/App/App.xcodeproj/project.pbxproj':`PRODUCT_BUNDLE_IDENTIFIER = ${appId};`};
const wrongId=Object.entries(idFiles).filter(([f,t])=>!fs.readFileSync(f,'utf8').includes(t)).map(([f])=>f);
if(wrongId.length)throw Error('App ID '+appId+' is missing in: '+wrongId.join(', '));
console.log(`App ID ${appId} consistent`);
console.log(`Version ${version} consistent · Android versionCode ${code} · iOS build ${[...builds][0]}`);
