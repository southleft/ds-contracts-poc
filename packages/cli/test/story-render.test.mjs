import test from 'node:test';import assert from 'node:assert/strict';import React from 'react';import {renderStory} from '../src/roundtrip/story-render.mjs';
const Component=props=>React.createElement('div',props), Other=props=>React.createElement('div',props), module={default:{component:Component,args:{size:'small',enabled:true},render:args=>React.createElement(Component,{...args},React.createElement('button',null,'Actual caller child'))},Case:{args:{size:'medium'}}};
test('actual story-owned child remains; declared inputs keep exact presence/types and variant precedence',()=>{
 const e=renderStory(React,module,Component,'Case',{size:'large'},{size:'compact',enabled:false,label:'',count:0,nullable:null,explicit:undefined});assert.equal(e.type,Component);assert.equal(e.props.size,'compact');assert.equal(e.props.enabled,false);assert.equal(e.props.label,'');assert.equal(e.props.count,0);assert.equal(e.props.nullable,null);assert(Object.hasOwn(e.props,'explicit'));assert.equal(e.props.children.type,'button');
 assert.throws(()=>renderStory(React,module,Component,'Case',{}, {children:'ignored'}),/overrode-input:children/);
});
test('wrong component, missing/function story, wrappers, overridden or omitted inputs refuse',()=>{
 assert.throws(()=>renderStory(React,module,Other,'Case',{},{}),/component-identity/);assert.throws(()=>renderStory(React,module,Component,'Missing',{},{}),/object-export/);
 assert.throws(()=>renderStory(React,{...module,Case:()=>{}},Component,'Case',{},{}),/object-export/);
 for(const render of [a=>React.createElement(Other,a),a=>React.createElement(React.Fragment,null,React.createElement(Component,a)),a=>Promise.resolve(React.createElement(Component,a))])assert.throws(()=>renderStory(React,{...module,Case:{render}},Component,'Case',{},{}),/root-identity/);
 for(const render of [a=>React.createElement(Component,{...a,enabled:true}),a=>{const {enabled,...rest}=a;return React.createElement(Component,rest);}])assert.throws(()=>renderStory(React,{...module,Case:{render}},Component,'Case',{}, {enabled:false}),/overrode-input:enabled/);
});
test('unsupported annotation/context channels refuse instead of being silently skipped',()=>{
 for(const channel of ['decorators','loaders','play','beforeEach','experimental_afterEach','globals','mount'])for(const location of ['default','Case']){
  const m={...module,[location]:{...module[location],[channel]:[]}};assert.throws(()=>renderStory(React,m,Component,'Case',{},{}),new RegExp('unsupported-story-context:'+channel));
 }
 assert.throws(()=>renderStory(React,{...module,Case:{render:(args,ctx)=>React.createElement(Component,{...args,title:ctx.globals.title})}},Component,'Case',{},{}),/unsupported-story-render-context/);
 for(const key of ['key','ref','__proto__'])assert.throws(()=>renderStory(React,module,Component,'Case',{}, {[key]:'reserved'}),/reserved-input/);
 for(const query of [c=>Object.hasOwn(c,'globals'),c=>Object.getPrototypeOf(c),c=>Object.isExtensible(c),c=>Object.keys(c)])assert.throws(()=>renderStory(React,{...module,Case:{render:(a,c)=>{query(c);return React.createElement(Component,a);}}},Component,'Case',{},{}),/unsupported-story-render-context/);
 for(const bad of [Object.create({decorators:[]}),{get render(){throw Error('getter executed');}},{args:{get label(){throw Error('getter executed');}}}])assert.throws(()=>renderStory(React,{...module,Case:bad},Component,'Case',{},{}),/story-object-export-required|story-args-object-required/);
});
