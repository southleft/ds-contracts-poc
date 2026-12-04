import assert from 'node:assert/strict';
import {nativeTextInputStamp,textInputSurrogate} from '../../../../core/figma-native-text-input.ts';
import {authoredButton} from './authored-button.mjs';
export function authoredField(component,contract,appearance){
 const stamp=nativeTextInputStamp(contract);if(!stamp)return;
 const captured=appearance===component.appearance,surrogate=textInputSurrogate(contract,stamp.path,stamp.attrs);
 let validation=appearance;
 if(appearance){const field=appearance.parts[stamp.path.at(-1)],placeholder=appearance.parts.placeholder,root=appearance.parts.root;
  const element=p=>p?.element??p?.code?.element,selector=p=>p?.selector??p?.code?.selector;
  assert(element(root)==='label'&&element(field)==='input'&&element(placeholder)==='input::placeholder'&&placeholder.parent===stamp.path.at(-1)&&selector(field)===selector(placeholder),'authored-behavior-invalid: native field ownership');
  if(!captured)assert(field.fieldBox===true&&placeholder.fieldPlaceholder===true&&!field.presentWhen&&!placeholder.presentWhen,'authored-behavior-invalid: native field reader declaration');
  validation={...appearance,parts:{...appearance.parts,root:{...root,element:'button',code:{...root.code,element:'button'}}}};
 }
 const result=authoredButton(component,surrogate,validation,{captured});return {...result,semantics:{element:'label',nativeTextInput:stamp}};
}
