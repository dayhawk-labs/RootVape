import type {ComponentPropsWithRef} from 'react';import {Icon} from './Icons';
/** Native disclosure semantics, with one shared arrow that follows `open`. */
export function DisclosureSummary({children,className='',...props}:ComponentPropsWithRef<'summary'>){
 return <summary {...props} className={'disclosure-summary'+(className?' '+className:'')}><span className="disclosure-label">{children}</span><Icon name="chevron-down" size={16}/></summary>;
}
