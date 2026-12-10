(()=>{var x,Ae,Ce,L,ke,ce,Le,ue,Ue,Pe,Se,Pt,J=Symbol.for("pv"),fe={},de=[],Mt=/^m(i|n|o|s|text|space)$/,ze=Array.isArray,Me=de.slice,H=Object.assign;function z(t){t&&t.parentNode&&t.remove()}function c(t,e,n){var o,i,r,a={},u=arguments.length;for(r in e)r=="key"?o=e[r]:r=="ref"&&typeof t!="function"?i=e[r]:a[r]=e[r];return u>2&&(a.children=u>3?Me.call(arguments,2):n),Z(t,a,o,i,null)}function Z(t,e,n,o,i){var r={type:t,props:e,key:n,ref:o,__k:null,__:null,__b:0,__e:null,__c:null,constructor:J,__v:i||++Ae,__i:-1,__u:0};return!i&&x.vnode&&x.vnode(r),r}function R(t){return t.children}function W(t,e){this.props=t,this.context=e,this.__g=0}function q(t,e){if(e!=null){for(var n;e<t.__k.length;e++)if((n=t.__k[e])&&n.__e)return n.__e;if(typeof t.type!="function"||t.props.__P)return null}return t.__&&q(t.__,t.__i+1)}function je(t){(8&t.__g||(t.__g|=8,L.push(t),ce++))&&ke==x.debounceRendering||((ke=x.debounceRendering)||queueMicrotask)(He)}function He(){try{for(var t,e,n,o,i,r,a,u=1;L.length;)if(x.__k&&x.__k(),L.length>u&&L.sort(Le),t=L.shift(),u=L.length,t&&8&t.__g&&(i=t.__P)&&(o=(e=t.__v).__e,r=[],a=[],(n=H({constructor:J},e)).__v=e.__v+1,x.vnode&&x.vnode(n),Ee(i,n,e,t.__n,i.namespaceURI,32&e.__u?[o]:null,r,o||q(e),32&e.__u,a),n.__v=e.__v,n.__.__k[n.__i]=n,We(r,n,a),e.__=e.__e=null,n.__e!=o))for(;(n=n.__)&&n.__c&&!n.props.__P;)n.__e=null,n.__k.some(function(f){return f&&(n.__e=f.__e)})}finally{(ce=L.length)&&(ke||queueMicrotask)(He)}}function qe(t,e,n,o,i,r,a,u,f,v,l){var d,_,s,p,k,m,y,g=o.__k||de;for(ze(e)||(e=[e]),f=Et(n,e,g,f,m=e.length),d=0;d<m;d++)(s=n.__k[d])!=null&&(_=~s.__i&&g[s.__i]||fe,s.__i=d,y=Ee(t,s,_,i,r,a,u,f,v,l),p=s.__e,(_.ref!=s.ref||8&_.__u)&&(_.ref&&Te(_.ref,null,s,_),s.ref&&l.push(s.ref,s.__c||p,s)),k=k||p,!(4&s.__u)||s.__v&&f&&f==_.__e&&typeof s.type=="function"?typeof s.type=="function"&&y!==void 0?f=y:p&&(f=p.nextSibling):f=Ve(s,f,t,!_.__v),_.__&&(_.__=_.__e=null),s.__u&=-21);return n.__e=k,f}function Et(t,e,n,o,i){var r,a,u,f,v,l,d,_,s,p=n.length,k=p,m=0,y=0,g=t.__k=Array(i);for(r=0;r<i;r++)(a=e[r])!=null&&typeof a!="boolean"&&typeof a!="function"?(typeof a!="object"||a.constructor===String?a=g[r]=Z(null,a):ze(a)?a=g[r]=Z(R,{children:a}):a.constructor===J&&a.__b?a=g[r]=Z(a.type,a.props,a.key,a.ref,a.__v):g[r]=a,f=r+m,a.__=t,a.__b=t.__b+1,u=null,~(v=a.__i=Tt(a,n,f,k))&&(k--,(u=n[v])&&(u.__u|=2)),u&&u.__v?(a.__u|=16,v==f-1?m--:v==f+1?m++:v!=f&&(v>f?m--:m++,y=1)):(~v||(i>p?m--:i<p&&m++),typeof a.type!="function"&&(a.__u|=4))):g[r]=null;if(y){for(l=[],d=[],r=0;r<i;r++)if((a=g[r])&&16&a.__u){for(m=0,_=l.length;m<_;)l[s=m+_>>1]<a.__i?m=s+1:_=s;l[m]=a.__i,d[r]=m+1}for(m=l.length;r--;)d[r]&&(d[r]==m?m--:g[r].__u|=4)}if(k)for(r=0;r<p;r++)!(u=n[r])||2&u.__u||(u.__e==o&&(o=q(u)),$e(u,u));return o}function Ve(t,e,n,o){var i,r,a,u,f;if(typeof t.type=="function"){if(t.props.__P)return e;if(i=t.__k)for(r=0;r<i.length;r++)(a=i[r])&&(a.__=t,e=Ve(a,e,n,!1));return e}for(e&&!e.parentNode&&(e=q(t))&&!e.parentNode&&(e=null),u=t.__e,f=e;f&&f.nodeType==8;)f=f.nextSibling;for(u!=f&&(!o&&n.moveBefore&&u.parentNode?n.moveBefore(u,e):n.insertBefore(u,e||null)),e=u;(e=e&&e.nextSibling)&&e.nodeType==8&&!e.data.startsWith("$s"););return e}function Tt(t,e,n,o){var i,r=t.key,a=t.type,u=e[n],f=u&&!(2&u.__u);if(u===null&&r==null||f&&r==u.key&&a==u.type)return n;if(o>(f?1:0)){for(i=n-1;i>=0;i--)if((u=e[i])&&!(2&u.__u)&&r==u.key&&a==u.type)return i;for(i=n+1;i<e.length;i++)if((u=e[i])&&!(2&u.__u)&&r==u.key&&a==u.type)return i}return-1}function Re(t,e,n){n==null&&(n=""),e[0]=="-"?t.setProperty(e,n):t[e]=n}function se(t,e,n,o,i){var r,a;if(e=="style")if(typeof n=="string")t.style.cssText=n;else{if(typeof o=="string"&&(t.style.cssText=o=""),o)for(e in o)n&&e in n||Re(t.style,e);if(n)for(e in n)o&&n[e]===o[e]||Re(t.style,e,n[e])}else if(e[0]=="o"&&e[1]=="n")typeof n!="function"&&(n=null),(t.__e||(t.__e={}))[e]=n,n&&typeof o=="function"||(a=Se[e]||(Se[e]=$t(e)),(t.__a||(t.__a={}))[e]=Pe,r=e!=(e=e.replace(Ue,"$1")),(e=e.slice(2))[0]<"a"&&(e=e.toLowerCase()),n?t.addEventListener(e,a,r):t.removeEventListener(e,a,r));else{if(i=="http://www.w3.org/2000/svg")e=e.replace(/xlink(H|:h)/,"h").replace(/sName$/,"s");else if(e!="width"&&e!="height"&&e!="href"&&e!="list"&&e!="form"&&e!="tabIndex"&&e!="download"&&e!="rowSpan"&&e!="colSpan"&&e!="role"&&e!="popover"&&e in t)try{return void(t[e]=n??"")}catch{}if(typeof n=="function")return;n==null||n===!1&&e[4]!="-"?t.removeAttribute(e):t.setAttribute(e,e=="popover"&&n==1?"":n)}}function $t(t){return function(e){var n=this.__e;if(n){if(n=n[t],e[ue]==null)e[ue]=Pe++;else if(e[ue]<this.__a[t])return;return n(x.event?x.event(e):e)}}}function Ee(t,e,n,o,i,r,a,u,f,v){var l,d,_,s,p,k,m,y,g,C,w,P,S,h,b,E,$,F,I=e.type;if(e.constructor!==J)return null;128&n.__u&&(f=32&n.__u,l=n.__c.__z)&&(e.__u|=f,d=r=[],l.nodeType==8?u=le(l,r):r.push(l),u=r[0]||u),(l=x.__b)&&l(e);e:if(typeof I=="function"){_=a.length;try{if(y=e.props,g=(l=I.prototype)&&l.render,C=(l=I.contextType)&&o[l.__c],w=l?C?C.props.value:l.__:o,(s=n.__c)?(e.__c=s,2&s.__g&&(s.__g|=1)):(g?e.__c=s=new I(y,w):(e.__c=s=new W(y,w),s.constructor=I,s.render=Ft),C&&C.sub(s),s.state||(s.state={}),s.__n=o,s.__g|=8,s.__h=[],s.__k=[]),g&&(s.__s||(s.__s=s.state),I.getDerivedStateFromProps&&(s.__s==s.state&&(s.__s=H({},s.__s)),H(s.__s,I.getDerivedStateFromProps(y,s.__s)))),p=s.props,k=s.state,s.__v=e,n.__c){if(y!==p&&g&&!I.getDerivedStateFromProps&&s.componentWillReceiveProps&&s.componentWillReceiveProps(y,w),e.__v==n.__v&&!(8&s.__g)||!(4&s.__g)&&s.shouldComponentUpdate&&s.shouldComponentUpdate(y,s.__s,w)===!1){e.__v!=n.__v&&(s.props=y,s.state=s.__s,s.__g&=-9),e.__e=n.__e,e.__k=n.__k,e.__k.some(function(N){N&&(N.__=e)}),de.push.apply(s.__h,s.__k),s.__k=[],s.__h.length&&a.push(s),u=q(n);break e}s.componentWillUpdate&&s.componentWillUpdate(y,s.__s,w),g&&s.componentDidUpdate&&s.__h.push(function(){s.componentDidUpdate(p,k,m)})}else g&&!I.getDerivedStateFromProps&&s.componentWillMount&&s.componentWillMount(),g&&s.componentDidMount&&s.__h.push(s.componentDidMount);s.context=w,s.props=y,s.__P=t,s.__g&=-5,P=x.__r,S=g?1:25;do s.__g&=-9,P&&P(e),l=s.render(s.props,s.state=s.__s,s.context);while(8&s.__g&&--S);g&&(de.push.apply(s.__h,s.__k),s.__k=[]),s.state=s.__s,s.getChildContext&&(o=H({},o,s.getChildContext())),g&&n.__c&&s.getSnapshotBeforeUpdate&&(m=s.getSnapshotBeforeUpdate(p,k)),h=l&&l.type===R&&l.key==null?l.props.children:l,y.__P&&(l=u,i=(t=y.__P).namespaceURI,f=r=null,n.props&&n.props.__P!=t&&(n.__k.some(function(N){N&&$e(N,N)}),n.__k=null),u=n.__k&&q(n,0)),u=qe(t,h,e,n,o,i,r,a,u,f,v),y.__P&&(e.__e=null,u=l),e.__u&=-161,d&&d.some(z),s.__h.length&&a.push(s),1&s.__g&&(s.__g&=-4)}catch(N){if(a.length=_,e.__v=null,f||r)if(N&&N.then){if(e.__u|=128|f,r){for(~($=r.indexOf(u||void 0))||($=r.length);(F=r[$-1])&&F.nodeType==8;)$--;for(;$<r.length;$++)if(F=r[$])if(r[$]=null,b){if(F==E)break}else{if(F.nodeType!=8)break;F.data.startsWith("$s")&&(E=le(b=F))}}if(!b){for(;u&&u.nodeType==8&&u.nextSibling;)u=u.nextSibling;b=u}(l=le(b=e.__c.__z||(e.__c.__z=b)))?(e.__e=b,u=l):e.__e=u,u=u&&u.nextSibling}else r&&r.some(z);else e.__e=n.__e;e.__k||(e.__k=n.__k||[]),e.__k.some(function(ae){ae&&(ae.__=e)}),N&&N.then||Oe(e),(l=n.__c)&&l.__v!=e&&((e.__c=l).__v=e),x.__e(N,e,n)}}else u=e.__e=Bt(n.__e,e,n,o,i,r,a,f,v,t);return(l=x.diffed)&&l(e),u}function le(t,e){if(t&&t.nodeType==8&&t.data.startsWith("$s"))for(var n=1;t=t.nextSibling;){if(t.nodeType==8){if(t.data.startsWith("$s"))n++;else if(t.data.startsWith("/$s")&&!--n)return t}e&&e.push(t)}}function Oe(t){t&&(t.__c&&(t.__c.__g|=4),t.__k&&t.__k.some(Oe))}function We(t,e,n){for(var o=0;o<n.length;)Te(n[o++],n[o++],n[o++]);x.__c&&x.__c(e,t),t.some(function(i){try{t=i.__h,i.__h=[],t.some(function(r){r.call(i)})}catch(r){x.__e(r,i.__v)}})}function Bt(t,e,n,o,i,r,a,u,f,v){var l,d,_,s,p,k,m,y,g=n.props||fe,C=e.props,w=e.type;if(w=="svg"?i="http://www.w3.org/2000/svg":w=="math"?i="http://www.w3.org/1998/Math/MathML":i||(i="http://www.w3.org/1999/xhtml"),r){for(l=0;l<r.length;l++)if((p=r[l])&&(w?p.localName==w:p.nodeType==3)){t=p,r[l]=null;break}}if(!t){if(y=v.ownerDocument||document,!w)return y.createTextNode(C);t=y.createElementNS(i,w,C.is?C:v),u&&(x.__m&&x.__m(e,r),u=!1),r=null}if(w){if(v=w=="template"&&t.content||t,r=w=="textarea"&&C.defaultValue!=null?null:r&&Me.call(v.childNodes),!u&&r)for(g={},l=0;l<t.attributes.length;l++)g[(p=t.attributes[l]).name]=p.value;for(l in g)p=g[l],l=="dangerouslySetInnerHTML"?_=p:l=="children"||l in C||l=="value"&&"defaultValue"in C||l=="checked"&&"defaultChecked"in C||se(t,l,null,p,i);for(l in C)p=C[l],l=="children"?s=p:l=="dangerouslySetInnerHTML"?d=p:l=="value"?k=p:l=="checked"?m=p:u&&typeof p!="function"||g[l]===p||se(t,l,p,g[l],i);d?(u||_&&(d.__html==_.__html||d.__html==t.innerHTML)||(t.innerHTML=d.__html),e.__k=[]):(_&&(t.textContent=""),(w=="foreignObject"||i=="http://www.w3.org/1998/Math/MathML"&&Mt.test(w))&&(i="http://www.w3.org/1999/xhtml"),qe(v,s,e,n,o,i,r,a,r?r[0]:n.__k&&q(n,0),u,f),r&&r.some(z)),u&&w!="textarea"||(l="value",w=="progress"&&k==null?t.removeAttribute(l):k==null||k===t[l]&&(w!="progress"||k)||se(t,l,k,g[l],i),l="checked",m!=null&&m!=t[l]&&se(t,l,m,g[l],i))}else g===C||u&&t.data==C||(t.data=C);return t}function Te(t,e,n,o){try{typeof t=="function"?e?e.__x=t(e)||1:o&&(o=o.__c||o.__e)&&(e=o.__x)&&(o.__x=null,typeof e=="function"?e():t(null)):t.current=e}catch(i){x.__e(i,n)}}function $e(t,e,n){var o,i,r,a;if(x.unmount&&x.unmount(t),!(o=t.ref)||o.current&&o.current!=t.__e||Te(o,null,e,t),o=t.__c){if(o.componentWillUnmount)try{o.componentWillUnmount()}catch(u){x.__e(u,e)}o.__P=o.__n=null}if(o=t.__k)for(a=0;a<o.length;a++)o[a]&&$e(o[a],e,typeof t.type!="function"||n&&!t.props.__P);n||((o=t.__c)&&(o=o.__z)&&(i=le(o,r=[]))&&(o==t.__e&&r.some(z),z(i),z(o)),z(t.__e)),t.__e=t.__c=t.__=null}function Ft(t,e,n){return this.constructor(t,n)}function Be(t,e){var n,o,i,r;x.__&&x.__(t,e),e.nodeType==9&&(e=e.documentElement),o=(n=t&&32&t.__u)?null:e.__k,e.__k=Z(R,{children:[t]}),i=[],r=[],Ee(e,e.__k,o||fe,fe,e.namespaceURI,o?null:e.firstChild?Me.call(e.childNodes):null,i,o?o.__e:e.firstChild,n,r),We(i,e.__k,r),e.__k.props.children=null}x={__e:function(t,e,n,o){for(var i,r,a;e=e.__;)if((i=e.__c)&&(e=i.__v)&&!(1&i.__g)){i.__g|=4;try{if((a=(r=i.constructor)&&r.getDerivedStateFromError)&&i.setState(r.getDerivedStateFromError(t)),i.componentDidCatch&&(i.componentDidCatch(t,o||{}),a=1),a&&8&i.__g)return void(i.__g|=2)}catch(u){t=u}}throw ce=0,t}},Ae=0,Ce=function(t){return t!=null&&t.constructor===J},W.prototype.setState=function(t,e){var n=this.__s;n&&n!=this.state||(n=this.__s=H({},this.state)),typeof t=="function"&&(t=t(H({},n),this.props)),t&&(H(n,t),this.__v&&(e&&this.__k.push(e),je(this)))},W.prototype.forceUpdate=function(t){this.__v&&(this.__g|=4,t&&this.__h.push(t),je(this))},W.prototype.render=R,L=[],ce=0,Le=function(t,e){return t.__v.__b-e.__v.__b},ue=Symbol(),Ue=/(PointerCapture)$|Capture$/i,Pe=0,Se={},Pt=0;var et,Q,Qe,Nt=Object.is,Fe=0,tt=[],pe=[],B=x,Ye=B.__r,Xe=B.diffed,Ge=B.__c,Ke=B.unmount;function Dt(t){var e=et++;B.__h&&B.__h(Q,e,Fe||t),Fe=0;var n=Q.__H||(Q.__H={__:[],__h:[]});return n.__[e]||(n.__[e]={})}function Y(t){return Fe=5,_e(function(){return{current:t}},[])}function _e(t,e){var n=Dt(7);return Rt(n.__H,e)&&(n.__=t(),n.__H=e),n.__}function nt(t){for(var e,n=[],o=function(){try{ee(e)}catch(i){t?B.__e(i,{__:(e=e.__P)&&e.__v}):(e.__c=function(){throw i},n.push(e))}};e=pe.shift();)o();pe=n}function It(){var t;do for(nt(1);t=tt.shift();){var e=t.__H;if(t.__P&&e)try{e.__h.some(ee),e.__h.some(Ne),e.__h=[]}catch(n){e.__h=[],B.__e(n,t.__v)}}while(pe.length)}B.__k=nt,B.__r=function(t){Ye&&Ye(t);var e=t.__c,n=e.__H;n&&(Q==e?e.__h=[]:(n.__h.some(ee),n.__h.some(Ne)),n.__h=[],n.__.some(function(o){o.__N&&(o.__=o.__N),o.u=o.__N=void 0})),Q=e,et=0},B.diffed=function(t){Xe&&Xe(t);var e=t.__c;e&&e.__H&&(e.__H.__h.length&&Je(tt.push(e)),e.__H.__.some(function(n){n.u&&(n.__H=n.u)})),Q=null},B.__c=function(t,e){e.some(function(n){try{n.__h.some(ee),n.__h=n.__h.filter(function(o){return!o.__||Ne(o)})}catch(o){n.__h=[function(){throw o}]}}),Ge&&Ge(t,e)},B.unmount=function(t){Ke&&Ke(t);var e,n,o=t.__c;o&&o.__H&&(o.__H.__.some(function(i){try{if(i.__P&&i.__c){if(n===void 0){for(n=t.__;n&&(!n.__c||!n.__c.__P);)n=n.__;n=n&&n.__c}i.__P=n,Je(pe.push(i))}else ee(i)}catch(r){e=r}}),o.__H=void 0,e&&B.__e(e,o.__v))};var Ze=typeof requestAnimationFrame=="function";function jt(t){var e=function(){clearTimeout(n),Ze&&cancelAnimationFrame(o),setTimeout(t)},n=setTimeout(e,35),o=Ze&&requestAnimationFrame(e)}function Je(t){t!=1&&Qe==B.requestAnimationFrame||((Qe=B.requestAnimationFrame)||jt)(It)}function ee(t){var e=t.__c;typeof e=="function"&&(t.__c=void 0,e())}function Ne(t){t.__c=t.__()}function Rt(t,e){return!t||t.length!=e.length||e.some(function(n,o){return!Nt(n,t[o])})}var At=Symbol.for("preact-signals");function be(){if(A>1)A--;else{var t,e=!1;for((function(){var i=he;for(he=void 0;i!==void 0;){var r=i.S;if(r.v===i.v)for(var a=r.t;a!==void 0;a=a.x)a.i===i.i&&(a.i=r.i);i=i.o}})();ne!==void 0;){var n=ne;for(ne=void 0,ve++;n!==void 0;){var o=n.u;if(n.u=void 0,n.f&=-3,!(8&n.f)&&it(n))try{n.c()}catch(i){e||(t=i,e=!0)}n=o}}if(ve=0,A--,e)throw t}}function X(t){if(A>0)return t();De=++Lt,A++;try{return t()}finally{be()}}var te,M=void 0;function oe(t){var e=M,n=te;M=void 0,te=void 0;try{return t()}finally{M=e,te=n}}var ne=void 0,A=0,ve=0,Lt=0,De=0,he=void 0,ge=0;function ot(t){if(M!==void 0){var e=t.n;if(e===void 0||e.t!==M)return e={i:0,S:t,p:M.s,n:void 0,t:M,e:void 0,x:void 0,r:e},M.s!==void 0&&(M.s.n=e),M.s=e,t.n=e,32&M.f&&t.S(e),e;if(e.i===-1)return e.i=0,e.n!==void 0&&(e.n.p=e.p,e.p!==void 0&&(e.p.n=e.n),e.p=M.s,e.n=void 0,M.s.n=e,M.s=e),e}}function T(t,e){this.v=t,this.i=0,this.n=void 0,this.t=void 0,this.l=0,this.W=e?.watched,this.Z=e?.unwatched,this.name=e?.name}T.prototype.brand=At;T.prototype.h=function(){return!0};T.prototype.S=function(t){var e=this,n=this.t;n!==t&&t.e===void 0&&(t.x=n,this.t=t,n!==void 0?n.e=t:oe(function(){var o;(o=e.W)==null||o.call(e)}))};T.prototype.U=function(t){var e=this;if(this.t!==void 0){var n=t.e,o=t.x;n!==void 0&&(n.x=o,t.e=void 0),o!==void 0&&(o.e=n,t.x=void 0),t===this.t&&(this.t=o,o===void 0&&oe(function(){var i;(i=e.Z)==null||i.call(e)}))}};T.prototype.subscribe=function(t){var e=this;return j(function(){var n=e.value;oe(function(){return t(n)})},{name:"sub"})};T.prototype.valueOf=function(){return this.value};T.prototype.toString=function(){return this.value+""};T.prototype.toJSON=function(){return this.value};T.prototype.peek=function(){var t=this;return oe(function(){return t.value})};Object.defineProperty(T.prototype,"value",{get:function(){var t=ot(this);return t!==void 0&&(t.i=this.i),this.v},set:function(t){if(t!==this.v){if(ve>100)throw new Error("Cycle detected");(function(n){A!==0&&ve===0&&n.l!==De&&(n.l=De,he={S:n,v:n.v,i:n.i,o:he})})(this),this.v=t,this.i++,ge++,A++;try{for(var e=this.t;e!==void 0;e=e.x)e.t.N()}finally{be()}}}});function D(t,e){return new T(t,e)}function it(t){for(var e=t.s;e!==void 0;e=e.n)if(e.S.i!==e.i||!e.S.h()||e.S.i!==e.i)return!0;return!1}function rt(t){for(var e=t.s;e!==void 0;e=e.n){var n=e.S.n;if(n!==void 0&&(e.r=n),e.S.n=e,e.i=-1,e.n===void 0){t.s=e;break}}}function at(t){for(var e=t.s,n=void 0;e!==void 0;){var o=e.p;e.i===-1?(e.S.U(e),o!==void 0&&(o.n=e.n),e.n!==void 0&&(e.n.p=o)):n=e,e.S.n=e.r,e.r!==void 0&&(e.r=void 0),e=o}t.s=n}function V(t,e){T.call(this,void 0,e),this.x=t,this.s=void 0,this.g=ge-1,this.f=4}V.prototype=new T;V.prototype.h=function(){if(this.f&=-3,1&this.f)return!1;if((36&this.f)==32||(this.f&=-5,this.g===ge))return!0;if(this.g=ge,this.f|=1,this.i>0&&!it(this))return this.f&=-2,!0;var t=M;try{rt(this),M=this;var e=this.x();(16&this.f||this.v!==e||this.i===0)&&(this.v=e,this.f&=-17,this.i++)}catch(n){this.v=n,this.f|=16,this.i++}return M=t,at(this),this.f&=-2,!0};V.prototype.S=function(t){if(this.t===void 0){this.f|=36;for(var e=this.s;e!==void 0;e=e.n)e.S.S(e)}T.prototype.S.call(this,t)};V.prototype.U=function(t){if(this.t!==void 0&&(T.prototype.U.call(this,t),this.t===void 0)){this.f&=-33;for(var e=this.s;e!==void 0;e=e.n)e.S.U(e)}};V.prototype.N=function(){if(!(2&this.f)){this.f|=6;for(var t=this.t;t!==void 0;t=t.x)t.t.N()}};Object.defineProperty(V.prototype,"value",{get:function(){if(1&this.f)throw new Error("Cycle detected");var t=ot(this);if(this.h(),t!==void 0&&(t.i=this.i),16&this.f)throw this.v;return this.v}});function U(t,e){return new V(t,e)}function st(t){var e=t.j;if(t.j=void 0,typeof e=="function"){A++;var n=M;M=void 0;try{e()}catch(o){throw t.f&=-2,t.f|=8,Ie(t),o}finally{M=n,be()}}}function Ie(t){for(var e=t.s;e!==void 0;e=e.n)e.S.U(e);t.x=void 0,t.s=void 0,st(t)}function Ut(t){if(M!==this)throw new Error("Out-of-order effect");at(this),M=t,this.f&=-2;try{8&this.f&&Ie(this)}finally{be()}}function G(t,e){this.x=t,this.j=void 0,this.s=void 0,this.u=void 0,this.f=32,this.name=e?.name,te&&te.push(this)}G.prototype.c=function(){var t=this.S();try{if(8&this.f||this.x===void 0)return;var e=this.x();typeof e=="function"&&(this.j=e)}finally{t()}};G.prototype.S=function(){if(1&this.f)throw new Error("Cycle detected");this.f|=1,this.f&=-9,st(this),rt(this),A++;var t=M;return M=this,Ut.bind(this,t)};G.prototype.N=function(){2&this.f||(this.f|=2,this.u=ne,ne=this)};G.prototype.d=function(){this.f|=8,1&this.f||Ie(this)};G.prototype.dispose=function(){this.d()};function j(t,e){var n=new G(t,e);try{n.c()}catch(i){throw n.d(),i}var o=n.d.bind(n);return o[Symbol.dispose]=o,o}var ut,ye,me,zt=typeof window<"u"&&!!window.__PREACT_SIGNALS_DEVTOOLS__;var lt=[];j(function(){ut=this.N})();function K(t,e){x[t]=e.bind(null,x[t]||function(){})}function ie(t){if(me){var e=me;me=void 0,e()}me=t&&t.S()}function ct(t){var e=this,n=t.data,o=qt(n);o.name="ReactiveDom",o.value=n;var i=_e(function(){for(var u=e,f=e.__v;f=f.__;)if(f.__c){f.__c.__$f|=4;break}var v=U(function(){var s=o.value.value;return s===0?0:s===!0?"":s||""}),l=U(function(){return!Array.isArray(v.value)&&!Ce(v.value)}),d=j(function(){if(this.N=ft,l.value){var s=v.value;u.__v&&u.__v.__e&&u.__v.__e.nodeType===3&&(u.__v.__e.data=s)}}),_=e.__$u.d;return e.__$u.d=function(){d(),_.call(this)},[l,v]},[]),r=i[0],a=i[1];return r.value?a.peek():a.value}ct.displayName="ReactiveTextNode";Object.defineProperties(T.prototype,{constructor:{configurable:!0,value:c(R,null).constructor},type:{configurable:!0,value:ct},props:{configurable:!0,get:function(){var t=this;return{data:{get value(){return t.value}}}}},__b:{configurable:!0,value:1}});K("__b",function(t,e){if(ie(),ye=void 0,typeof e.type=="string"){var n,o=e.props;for(var i in o)if(i!=="children"){var r=o[i];r instanceof T&&(n||(e.__np=n={}),n[i]=r,o[i]=r.peek())}}t(e)});K("__r",function(t,e){if(t(e),e.type!==R){ie();var n,o=e.__c;o&&(o.__$f&=-2,(n=o.__$u)===void 0&&(o.__$u=n=(function(i,r){var a;return j(function(){a=this},{name:r}),a.c=i,a})((function(i){return function(){var r;zt&&((r=this.y)==null||r.call(this)),i.__$f|=1,i.setState({})}})(o),typeof e.type=="function"?e.type.displayName||e.type.name:""))),ye=o,ie(n)}});K("__e",function(t,e,n,o){ie(),ye=void 0,t(e,n,o)});K("diffed",function(t,e){ie(),ye=void 0;var n;if(typeof e.type=="string"&&(n=e.__e)){var o=e.__np,i=e.props,r=n.U;if(r)for(var a in r){var u=r[a];u===void 0||o&&a in o||(u.d(),r[a]=void 0)}if(o){r||(r={},n.U=r);for(var f in o){var v=r[f],l=o[f];v===void 0?(v=Ht(n,f,l,i),r[f]=v):v.o(l,i)}}}t(e)});function Ht(t,e,n,o){var i=e in t&&t.ownerSVGElement===void 0,r=D(n);return{o:function(a,u){r.value=a,o=u},d:j(function(){this.N=ft;var a=r.value.value;o[e]!==a&&(o[e]=a,i?t[e]=a:a!=null&&(a!==!1||e[4]==="-")?t.setAttribute(e,a):t.removeAttribute(e))})}}K("unmount",function(t,e){if(typeof e.type=="string"){var n=e.__e;if(n){var o=n.U;if(o){n.U=void 0;for(var i in o){var r=o[i];r&&r.d()}}}var a=e.__np;if(a){var u=e.props;for(var f in a)u[f]=a[f]}e.__np=void 0}else{var v=e.__c;if(v){v.__$f|=8;var l=v.__$u;l&&(v.__$u=void 0,l.d())}}t(e)});K("__h",function(t,e,n,o){o<3&&(e.__$f|=2),t(e,n,o)});W.prototype.shouldComponentUpdate=function(t,e){if(this.__R)return!0;var n=this.__$u,o=n&&n.s!==void 0;for(var i in e)return!0;if(this.__f||typeof this.u=="boolean"&&this.u===!0){var r=2&this.__$f;if(!(o||r||4&this.__$f)||1&this.__$f)return!0}else if(!(o||4&this.__$f)||3&this.__$f)return!0;for(var a in t)if(a!=="__source"&&t[a]!==this.props[a])return!0;for(var u in this.props)if(!(u in t))return!0;return!1};function qt(t,e){return _e(function(){return D(t,e)},[])}var Vt=function(t){queueMicrotask(function(){queueMicrotask(t)})};function Ot(){X(function(){for(var t;t=lt.shift();)ut.call(t)})}function ft(){lt.push(this)===1&&(x.requestAnimationFrame||Vt)(Ot)}function dt(t={}){let e=D([]),n=D({autoSave:!1,autoMuxFmp4:!0,showFloatingPanel:!0,maxMemoryMB:512,panelPosition:null,...t}),o=D(!1),i=D(!1),r=D(!1),a=D(""),u=D({}),f=null,v=U(()=>e.value.filter(S=>!S.drmProtected)),l=U(()=>v.value[0]||null),d=U(()=>!!n.value.showFloatingPanel&&!i.value&&!r.value&&v.value.length>0);function _(S){if(!Array.isArray(S))return;let h=e.value.length;X(()=>{i.value&&S.length>h&&(i.value=!1),e.value=S})}function s(S){S&&(n.value={...n.value,...S})}function p(S,h){u.value={...u.value,[S]:h}}function k(S){let h=u.value[S.id];return typeof h=="string"?h:S.title||"\u672A\u547D\u540D\u89C6\u9891"}function m(){u.value={}}function y(S,h=2600){a.value=S,f&&clearTimeout(f),f=setTimeout(()=>{a.value="",f=null},h),f&&typeof f.unref=="function"&&f.unref()}function g(){o.value=!o.value}function C(){o.value=!1}function w(){X(()=>{i.value=!0,o.value=!1})}function P(S){r.value=!!S}return{sessions:e,settings:n,expanded:o,dismissed:i,isFullscreen:r,toast:a,draftNames:u,capturableSessions:v,primarySession:l,shouldShowFloating:d,setSessions:_,setSettings:s,setDraftName:p,getEffectiveName:k,clearDrafts:m,showToast:y,toggleExpanded:g,collapse:C,dismiss:w,setFullscreen:P}}function xe(t){if(!t||t<=0)return"0 B";let e=["B","KB","MB","GB"],n=0,o=t;for(;o>=1024&&n<e.length-1;)o/=1024,n++;return`${o.toFixed(o>=100||n===0?0:1)} ${e[n]}`}function pt(t){if(!t||!Number.isFinite(t)||t<=0)return"--:--";let e=Math.floor(t),n=Math.floor(e/3600),o=Math.floor(e%3600/60),i=e%60,r=String(o).padStart(2,"0"),a=String(i).padStart(2,"0");return n>0?`${n}:${r}:${a}`:`${r}:${a}`}function _t(t){if(!t||t.type==="direct")return".mp4";let n=(t.tracks||[]).filter(r=>r.totalBytes>0);return n.length===0||n.every(r=>r.isFmp4)?".mp4":n.some(r=>(r.mimeType||"").toLowerCase().includes("webm"))?".webm":".mp4"}function vt(t){let n=(t&&t.tracks||[]).filter(i=>i.totalBytes>0);if(n.length===0)return t?.type==="direct"?"\u76F4\u94FE MP4":"MSE \u6D41";let o=[...new Set(n.map(i=>i.kind).filter(i=>i!=="unknown"))];return o.includes("video")&&o.includes("audio")?"\u97F3\u89C6\u9891\u53CC\u8F68":o.includes("video")?"\u89C6\u9891\u8F68":o.includes("audio")?"\u97F3\u9891\u8F68":"MSE \u6D41"}function ht({size:t=12}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M4.5 3.2L12.8 8L4.5 12.8V3.2Z",fill:"currentColor"}))}function re({size:t=14}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M8 2.5V10.5M8 10.5L4.8 7.3M8 10.5L11.2 7.3M2.8 12.8H13.2",stroke:"currentColor","stroke-width":"1.75","stroke-linecap":"round","stroke-linejoin":"round"}))}function we({size:t=14}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("circle",{cx:"8",cy:"8",r:"5.6",stroke:"currentColor","stroke-width":"1.6"}),c("path",{d:"M8 4.8V8.2L10.3 9.6",stroke:"currentColor","stroke-width":"1.6","stroke-linecap":"round","stroke-linejoin":"round"}))}function O({size:t=14}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M3.2 8.4L6.5 11.6L12.8 4.6",stroke:"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round"}))}function gt({size:t=13}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M4.2 4.2L11.8 11.8M11.8 4.2L4.2 11.8",stroke:"currentColor","stroke-width":"1.75","stroke-linecap":"round"}))}function bt({size:t=14}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M4 6.2L8 10.2L12 6.2",stroke:"currentColor","stroke-width":"1.75","stroke-linecap":"round","stroke-linejoin":"round"}))}function mt({size:t=13}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M3 4.5H13M5.8 4.5V3.2C5.8 2.8 6.1 2.5 6.5 2.5H9.5C9.9 2.5 10.2 2.8 10.2 3.2V4.5M11.8 4.5L11.2 12.6C11.1 13.1 10.7 13.5 10.2 13.5H5.8C5.3 13.5 4.9 13.1 4.8 12.6L4.2 4.5",stroke:"currentColor","stroke-width":"1.5","stroke-linecap":"round","stroke-linejoin":"round"}))}function yt({size:t=12}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M8 2L13 4V8.2C13 11.2 10.9 13.4 8 14.2C5.1 13.4 3 11.2 3 8.2V4L8 2Z",stroke:"currentColor","stroke-width":"1.6","stroke-linejoin":"round"}))}function xt({percent:t=0,ready:e=!1,saved:n=!1,queued:o=!1,size:i=26}){let a=(i-2.5)/2,u=2*Math.PI*a,f=Math.min(100,Math.max(0,t)),v=u*(1-f/100),l=n||e;return c("div",{class:`vb-ring ${l?"is-done":o?"is-queued":""}`,style:{width:`${i}px`,height:`${i}px`}},c("svg",{width:i,height:i,viewBox:`0 0 ${i} ${i}`},c("circle",{class:"vb-ring-track",cx:i/2,cy:i/2,r:a,"stroke-width":2.5,fill:"none"}),c("circle",{class:"vb-ring-fill",cx:i/2,cy:i/2,r:a,"stroke-width":2.5,fill:"none","stroke-dasharray":u,"stroke-dashoffset":v,"stroke-linecap":"round"})),c("span",{class:"vb-ring-center"},l?c(O,{size:12}):c("span",{class:"vb-ring-pct"},f)))}function wt({session:t,filenameValue:e,onFilenameChange:n,onSave:o,onQueueSave:i,onCancelQueue:r,editable:a=!0}){let u=Y(null),f=t.bufferedRatio||0,v=Math.min(100,Math.round(f*100)),l=!!(t.type==="direct"||t.ended||f>=.985||t.memoryCapped),d=!!(t.queuedForSave&&!l),_=!!t.savedComplete,s=!!(t.saved&&!t.savedComplete),p=_t(t),k=vt(t),m=()=>((u.current?u.current.value:e)||t.title||"").trim(),y=P=>{P&&P.stopPropagation();let S=m();if(!l){d?r&&r(t.id):i&&i(t.id,{customFilename:S});return}o(t.id,{customFilename:S,partial:!!(t.memoryCapped&&!t.ended&&f<.985)})},g=P=>{P&&P.stopPropagation(),o(t.id,{customFilename:m(),partial:!0})},C=P=>{P.stopPropagation(),P.key==="Enter"&&!t.drmProtected?y():P.key==="Escape"&&P.target.blur()},w=t.memoryCapped?"\u5DF2\u8FBE\u5185\u5B58\u4E0A\u9650 \xB7 \u53EF\u5BFC\u51FA\u5F53\u524D\u7247\u6BB5":t.type==="direct"?"\u76F4\u94FE\u5C31\u7EEA \xB7 \u53EF\u76F4\u63A5\u4FDD\u5B58":t.ended?"\u64AD\u653E\u5B8C\u6210 \xB7 \u53EF\u5B8C\u6574\u4FDD\u5B58":f>=.985?"\u5DF2\u5B8C\u6574\u7F13\u5B58 \xB7 \u53EF\u4FDD\u5B58":d?`\u5DF2\u9884\u7EA6 \xB7 \u7F13\u51B2 ${v}% \u540E\u81EA\u52A8\u4FDD\u5B58`:`\u6B63\u5728\u7F13\u51B2 ${v}%`;return c("div",{class:`vb-card ${t.drmProtected?"is-drm":""}`},a&&!t.drmProtected?c("div",{class:"vb-input-wrap"},c("input",{ref:u,class:"vb-name-input",type:"text","data-role":"filename-input","data-session-id":t.id,value:e,placeholder:"\u8F93\u5165\u4FDD\u5B58\u6587\u4EF6\u540D",onInput:P=>n(t.id,P.currentTarget.value),onKeyDown:C,onClick:P=>P.stopPropagation()}),c("span",{class:"vb-ext-badge"},p)):c("div",{class:"vb-card-title",title:t.title||""},t.title||"\u672A\u547D\u540D\u89C6\u9891"),c("div",{class:"vb-meta"},c("span",{class:"vb-tag"},k),t.totalBytes>0&&c("span",{class:"vb-tag"},xe(t.totalBytes)),t.duration>0&&c("span",{class:"vb-tag"},pt(t.duration)),t.drmProtected&&c("span",{class:"vb-tag is-warn"},c(yt,{size:11})," DRM \u53D7\u4FDD\u62A4 \xB7 \u8DF3\u8FC7"),!t.drmProtected&&t.memoryCapped&&c("span",{class:"vb-tag is-warn"},"\u5DF2\u8FBE\u5185\u5B58\u4E0A\u9650"),!t.drmProtected&&d&&c("span",{class:"vb-tag is-warn"},"\u5F85\u7F13\u5B58\u5B8C\u81EA\u52A8\u4FDD\u5B58"),!t.drmProtected&&_&&c("span",{class:"vb-tag is-ready"},"\u5DF2\u5B8C\u6574\u4FDD\u5B58"),!t.drmProtected&&s&&c("span",{class:"vb-tag is-partial"},"\u5DF2\u5BFC\u51FA\u7247\u6BB5")),!t.drmProtected&&c(R,null,c("div",{class:"vb-bar-track"},c("div",{class:`vb-bar-fill ${l||_?"is-done":d?"is-queued":""}`,style:{width:`${t.type==="direct"?100:v}%`}})),t.lastError&&c("div",{class:"vb-error"},"\u4E0B\u8F7D\u672A\u6210\u529F\uFF1A",t.lastError),c("div",{class:"vb-card-foot"},c("span",{class:"vb-status"},w),c("div",{class:"vb-card-actions"},!l&&t.totalBytes>0&&c("button",{type:"button",class:"vb-ghost-btn","data-action":"save-partial","data-session-id":t.id,disabled:!!t.saving,title:"\u4EC5\u5BFC\u51FA\u76EE\u524D\u5DF2\u7F13\u51B2\u7684\u90E8\u5206\u7247\u6BB5",onClick:g},"\u5BFC\u51FA\u7247\u6BB5"),c("button",{type:"button",class:`vb-primary-btn ${_?"is-saved":d?"is-queued":""}`,"data-action":l?"save-session":d?"cancel-queue":"queue-save","data-session-id":t.id,disabled:!!t.saving,onClick:y},t.saving?c(re,{size:13}):l?_?c(O,{size:13}):c(re,{size:13}):c(we,{size:13}),c("span",null,t.saving?"\u4FDD\u5B58\u4E2D...":l?_?"\u5DF2\u5B8C\u6574\u4FDD\u5B58 \xB7 \u518D\u5B58":t.memoryCapped?"\u5BFC\u51FA\u5DF2\u7F13\u51B2\u7247\u6BB5":"\u4FDD\u5B58\u5B8C\u6574\u89C6\u9891":d?"\u5DF2\u9884\u7EA6 \xB7 \u53D6\u6D88":"\u7F13\u5B58\u5B8C\u81EA\u52A8\u4FDD\u5B58"))))))}function kt({store:t,actions:e,onDragEnd:n}){let o=Y(null),i=Y({dragging:!1,moved:!1,justDragged:!1,startX:0,startY:0,startRight:20,startBottom:20});if(!t.shouldShowFloating.value)return null;let r=t.capturableSessions.value,a=t.primarySession.value;if(!a)return null;let u=t.expanded.value,f=t.toast.value,v=t.settings.value,l=a.bufferedRatio||0,d=Math.min(100,Math.round(l*100)),_=!!(a.type==="direct"||a.ended||l>=.985||a.memoryCapped),s=!!(a.queuedForSave&&!_),p=!!a.savedComplete,k=a.totalBytes>0?xe(a.totalBytes):"\u76F4\u94FE\u89C6\u9891",m=(h,b={})=>{let E=t.sessions.value.find(F=>F.id===h),$=b.customFilename||(E?t.getEffectiveName(E):"\u89C6\u9891");e.onSave(h,b),t.showToast(b.partial?`\u5DF2\u5BFC\u51FA\u7247\u6BB5\uFF1A${$}`:`\u5DF2\u89E6\u53D1\u4FDD\u5B58\uFF1A${$}`)},y=(h,b={})=>{e.onQueueSave(h,b),t.showToast("\u5DF2\u9884\u7EA6\uFF1A\u7F13\u5B58\u5B8C\u5C06\u81EA\u52A8\u4FDD\u5B58\u5230\u672C\u5730")},g=h=>{e.onCancelQueue(h),t.showToast("\u5DF2\u53D6\u6D88\u9884\u7EA6\u4FDD\u5B58")},C=h=>{if(h.target.closest("button"))return;let b=o.current?.getRootNode()?.host;if(!b)return;let E=i.current;E.dragging=!0,E.moved=!1,E.startX=h.clientX,E.startY=h.clientY,E.startRight=parseInt(b.style.right||"20",10)||20,E.startBottom=parseInt(b.style.bottom||"20",10)||20;try{o.current.setPointerCapture(h.pointerId)}catch{}},w=h=>{let b=i.current;if(!b.dragging)return;let E=h.clientX-b.startX,$=h.clientY-b.startY;if((Math.abs(E)>4||Math.abs($)>4)&&(b.moved=!0),!b.moved)return;let F=o.current?.getRootNode()?.host;if(!F)return;let I=Math.max(16,window.innerWidth-220),N=Math.max(16,window.innerHeight-64),ae=Math.min(Math.max(12,Math.round(b.startRight-E)),I),Ct=Math.min(Math.max(12,Math.round(b.startBottom-$)),N);F.style.right=`${ae}px`,F.style.bottom=`${Ct}px`},P=h=>{let b=i.current;if(b.dragging){b.dragging=!1;try{o.current?.releasePointerCapture(h.pointerId)}catch{}if(b.moved){let E=o.current?.getRootNode()?.host;if(E){let $=parseInt(E.style.right||"20",10)||20,F=parseInt(E.style.bottom||"20",10)||20;n({right:$,bottom:F})}b.justDragged=!0,setTimeout(()=>{b.justDragged=!1},90)}}},S=()=>{i.current.justDragged||t.toggleExpanded()};return c("div",{class:"vb-wrap"},f&&c("div",{class:"vb-toast",role:"status"},c(O,{size:13}),c("span",null,f)),u&&c("div",{class:"vb-panel",role:"dialog","aria-label":"Video Browser"},c("div",{class:"vb-panel-header"},c("div",{class:"vb-brand"},c("span",{class:"vb-brand-icon"},c(ht,{size:11})),c("span",{class:"vb-brand-title"},"Video Browser"),c("span",{class:"vb-count-badge"},r.length)),c("div",{class:"vb-header-actions"},c("button",{type:"button",class:"vb-icon-btn",title:"\u6E05\u7A7A\u5F53\u524D\u9875\u8BB0\u5F55",onClick:h=>{h.stopPropagation(),t.clearDrafts(),e.onClear()}},c(mt,{size:13}),c("span",null,"\u6E05\u7A7A")),c("button",{type:"button",class:"vb-icon-btn",title:"\u6536\u8D77\u9762\u677F (Esc)",onClick:h=>{h.stopPropagation(),t.collapse()}},c(bt,{size:14})))),c("div",{class:"vb-list"},t.sessions.value.map(h=>c(wt,{key:h.id,session:h,filenameValue:t.getEffectiveName(h),onFilenameChange:(b,E)=>t.setDraftName(b,E),onSave:m,onQueueSave:y,onCancelQueue:g,editable:!0}))),c("div",{class:"vb-panel-footer"},c("label",{class:"vb-switch-row"},c("input",{type:"checkbox",class:"vb-switch-input",checked:!!v.autoSave,onChange:h=>e.onToggleSetting("autoSave",h.currentTarget.checked)}),c("span",{class:"vb-switch-track"}),c("span",null,"\u5168\u5C40\u7F13\u5B58\u5B8C\u81EA\u52A8\u4E0B\u8F7D")),c("span",{class:"vb-foot-hint"},"\u5355\u6E90\u96F6\u91CD\u590D \xB7 \u62D6\u62FD\u80F6\u56CA"))),c("div",{ref:o,class:`vb-pill ${u?"is-open":""}`,"data-action":"toggle-panel",onClick:S,onPointerDown:C,onPointerMove:w,onPointerUp:P,onPointerCancel:P},c(xt,{percent:a.type==="direct"?100:d,ready:_,saved:p,queued:s,size:28}),c("div",{class:"vb-pill-text"},c("span",{class:"vb-pill-main"},p?"\u5DF2\u5B8C\u6574\u4FDD\u5B58":s?`\u5DF2\u9884\u7EA6 \xB7 \u7F13\u51B2 ${d}%`:_?"\u89C6\u9891\u5DF2\u5C31\u7EEA":`\u6B63\u5728\u7F13\u51B2 ${d}%`),c("span",{class:"vb-pill-sub"},r.length>1?`${k} \xB7 \u5171 ${r.length} \u4E2A`:k)),c("button",{type:"button",class:`vb-pill-dl ${p?"is-saved":s?"is-queued":""}`,"data-action":"quick-save",disabled:!!a.saving,onClick:h=>{h.stopPropagation();let b=(t.draftNames.value[a.id]||"").trim()||void 0;_?m(a.id,{customFilename:b}):s?g(a.id):y(a.id,{customFilename:b})}},_?p?c(O,{size:12}):c(re,{size:12}):c(we,{size:12}),c("span",null,a.saving?"\u4FDD\u5B58\u4E2D":_?p?"\u5DF2\u4FDD\u5B58":"\u4FDD\u5B58":s?"\u5DF2\u9884\u7EA6":"\u7F13\u5B58\u5B8C\u4FDD\u5B58")),c("button",{type:"button",class:"vb-pill-close",title:"\u672C\u6B21\u9690\u85CF\u60AC\u6D6E\u6761","aria-label":"\u9690\u85CF",onClick:h=>{h.stopPropagation(),t.dismiss()}},c(gt,{size:12}))))}var St=`:host {
  all: initial;
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 2147483647;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", Roboto, sans-serif;
  color: #f8fafc;
  user-select: none;
  -webkit-font-smoothing: antialiased;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

.vb-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
}

.vb-toast {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(15, 23, 42, 0.94);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(74, 222, 128, 0.35);
  color: #86efac;
  font-size: 12px;
  font-weight: 500;
  padding: 7px 12px;
  border-radius: 999px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.4);
  animation: vbSpringIn 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}

.vb-panel {
  width: 372px;
  max-height: 468px;
  display: flex;
  flex-direction: column;
  background: rgba(15, 23, 42, 0.88);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 18px;
  box-shadow:
    0 24px 60px rgba(0, 0, 0, 0.52),
    0 1px 0 rgba(255, 255, 255, 0.08) inset;
  overflow: hidden;
  transform-origin: bottom right;
  animation: vbSpringIn 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes vbSpringIn {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.vb-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
}

.vb-brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.vb-brand-icon {
  width: 22px;
  height: 22px;
  border-radius: 7px;
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 10px rgba(59, 130, 246, 0.45);
}

.vb-brand-title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: #f8fafc;
}

.vb-count-badge {
  font-size: 11px;
  font-weight: 600;
  color: #93c5fd;
  background: rgba(59, 130, 246, 0.18);
  padding: 1px 7px;
  border-radius: 999px;
  font-variant-numeric: tabular-nums;
}

.vb-header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.vb-icon-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: rgba(148, 163, 184, 0.12);
  color: #cbd5e1;
  border: none;
  border-radius: 8px;
  height: 26px;
  padding: 0 8px;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.vb-icon-btn:hover {
  background: rgba(148, 163, 184, 0.24);
  color: #fff;
}

.vb-list {
  padding: 10px 12px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.vb-list::-webkit-scrollbar {
  width: 5px;
}

.vb-list::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.25);
  border-radius: 999px;
}

.vb-card {
  background: rgba(30, 41, 59, 0.68);
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 13px;
  padding: 11px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color 0.15s;
}

.vb-card:hover {
  border-color: rgba(148, 163, 184, 0.28);
}

.vb-input-wrap {
  display: flex;
  align-items: center;
  background: rgba(15, 23, 42, 0.58);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 8px;
  padding-right: 7px;
  transition: border-color 0.15s, background 0.15s;
}

.vb-input-wrap:focus-within {
  border-color: #60a5fa;
  background: rgba(15, 23, 42, 0.88);
}

.vb-name-input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  color: #f8fafc;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  padding: 6px 8px;
  outline: none;
  user-select: text;
}

.vb-ext-badge {
  font-size: 10.5px;
  font-weight: 600;
  color: #94a3b8;
  background: rgba(148, 163, 184, 0.14);
  padding: 2px 6px;
  border-radius: 5px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.vb-card-title {
  font-size: 13px;
  font-weight: 600;
  color: #f8fafc;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vb-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  font-size: 11px;
  color: #94a3b8;
}

.vb-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: rgba(148, 163, 184, 0.13);
  padding: 2px 7px;
  border-radius: 999px;
  font-variant-numeric: tabular-nums;
}

.vb-tag.is-ready {
  background: rgba(34, 197, 94, 0.16);
  color: #4ade80;
}

.vb-tag.is-warn {
  background: rgba(245, 158, 11, 0.18);
  color: #fbbf24;
}

.vb-bar-track {
  height: 5px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.18);
  overflow: hidden;
}

.vb-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #3b82f6, #60a5fa);
  transition: width 0.3s cubic-bezier(0.16, 1, 0.3, 1), background 0.3s ease;
}

.vb-bar-fill.is-done {
  background: linear-gradient(90deg, #16a34a, #4ade80);
}

.vb-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 1px;
}

.vb-status {
  font-size: 11px;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}

.vb-primary-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  color: #ffffff;
  border: none;
  border-radius: 9px;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 2px 12px rgba(37, 99, 235, 0.38);
  transition: transform 0.12s, filter 0.15s;
  white-space: nowrap;
}

.vb-primary-btn:hover:not(:disabled) {
  filter: brightness(1.09);
  transform: translateY(-0.5px);
}

.vb-primary-btn:active:not(:disabled) {
  transform: scale(0.98);
}

.vb-primary-btn.is-saved {
  background: linear-gradient(135deg, #16a34a, #15803d);
  box-shadow: 0 2px 12px rgba(22, 163, 74, 0.32);
}

.vb-primary-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.vb-panel-footer {
  padding: 10px 14px;
  border-top: 1px solid rgba(148, 163, 184, 0.14);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: #94a3b8;
  background: rgba(15, 23, 42, 0.42);
}

.vb-switch-row {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
  color: #cbd5e1;
  position: relative;
}

.vb-switch-input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.vb-switch-track {
  width: 28px;
  height: 16px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.3);
  position: relative;
  transition: background 0.18s ease;
  flex-shrink: 0;
}

.vb-switch-track::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
}

.vb-switch-input:checked + .vb-switch-track {
  background: #3b82f6;
}

.vb-switch-input:checked + .vb-switch-track::after {
  transform: translateX(12px);
}

.vb-foot-hint {
  font-size: 10.5px;
  color: #64748b;
}

/* Compact Floating Pill */
.vb-pill {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 6px 8px 6px 8px;
  background: rgba(15, 23, 42, 0.88);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(148, 163, 184, 0.24);
  border-radius: 999px;
  box-shadow:
    0 12px 34px rgba(0, 0, 0, 0.44),
    0 1px 0 rgba(255, 255, 255, 0.08) inset;
  cursor: grab;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
  touch-action: none;
}

.vb-pill:active {
  cursor: grabbing;
}

.vb-pill:hover,
.vb-pill.is-open {
  border-color: rgba(96, 165, 250, 0.58);
}

/* Circular SVG Progress Ring */
.vb-ring {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.vb-ring svg {
  transform: rotate(-90deg);
}

.vb-ring-track {
  stroke: rgba(148, 163, 184, 0.22);
}

.vb-ring-fill {
  stroke: #3b82f6;
  transition: stroke-dashoffset 0.32s cubic-bezier(0.16, 1, 0.3, 1), stroke 0.25s ease;
}

.vb-ring.is-done .vb-ring-fill {
  stroke: #22c55e;
}

.vb-ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #93c5fd;
}

.vb-ring.is-done .vb-ring-center {
  color: #4ade80;
}

.vb-ring-pct {
  font-size: 8.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.vb-pill-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  padding-right: 2px;
}

.vb-pill-main {
  font-size: 12px;
  font-weight: 600;
  color: #f8fafc;
}

.vb-pill-sub {
  font-size: 10px;
  color: #94a3b8;
}

.vb-pill-dl {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  color: #fff;
  border: none;
  border-radius: 999px;
  padding: 5px 11px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: filter 0.15s, transform 0.1s;
}

.vb-pill-dl:hover:not(:disabled) {
  filter: brightness(1.1);
}

.vb-pill-dl:active:not(:disabled) {
  transform: scale(0.97);
}

.vb-pill-dl.is-saved {
  background: linear-gradient(135deg, #16a34a, #15803d);
}

.vb-pill-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: transparent;
  border: none;
  color: #64748b;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.vb-pill-close:hover {
  background: rgba(148, 163, 184, 0.16);
  color: #e2e8f0;
}

.vb-tag.is-partial {
  background: rgba(148, 163, 184, 0.22);
  color: #cbd5e1;
}

.vb-bar-fill.is-queued {
  background: linear-gradient(90deg, #d97706, #fbbf24);
}

.vb-error {
  font-size: 11px;
  color: #fca5a5;
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.26);
  border-radius: 7px;
  padding: 5px 8px;
  line-height: 1.4;
}

.vb-card-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.vb-ghost-btn {
  display: inline-flex;
  align-items: center;
  background: rgba(148, 163, 184, 0.12);
  color: #cbd5e1;
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 8px;
  padding: 5px 9px;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s, color 0.15s;
}

.vb-ghost-btn:hover:not(:disabled) {
  background: rgba(148, 163, 184, 0.22);
  color: #f8fafc;
}

.vb-ghost-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.vb-primary-btn.is-queued {
  background: linear-gradient(135deg, #d97706, #b45309);
  box-shadow: 0 2px 12px rgba(217, 119, 6, 0.34);
}

.vb-ring.is-queued .vb-ring-fill {
  stroke: #f59e0b;
}

.vb-ring.is-queued .vb-ring-center {
  color: #fbbf24;
}

.vb-pill-dl.is-queued {
  background: linear-gradient(135deg, #d97706, #b45309);
}
`;(function(){"use strict";if(window!==window.top||window.__VB_PANEL__)return;let e="video-browser-floating-root",n=dt(),o={onSave:()=>{},onQueueSave:()=>{},onCancelQueue:()=>{},onClear:()=>{},onToggleSetting:()=>{}},i=null,r=null;function a(d){let _=d&&typeof d.right=="number"?d.right:20,s=d&&typeof d.bottom=="number"?d.bottom:20,p=Math.max(16,window.innerWidth-220),k=Math.max(16,window.innerHeight-64);return{right:Math.min(Math.max(12,Math.round(_)),p),bottom:Math.min(Math.max(12,Math.round(s)),k)}}function u(){if(!i)return;let d=a(n.settings.value.panelPosition);i.style.right=`${d.right}px`,i.style.bottom=`${d.bottom}px`}function f(){if(i&&document.documentElement.contains(i)){u();return}if(!document.documentElement)return;i=document.createElement("div"),i.id=e;let d=i.attachShadow({mode:"open"}),_=document.createElement("style");_.textContent=St,r=document.createElement("div"),d.appendChild(_),d.appendChild(r),document.documentElement.appendChild(i),u(),Be(c(kt,{store:n,actions:{onSave:(s,p)=>o.onSave(s,p),onQueueSave:(s,p)=>o.onQueueSave(s,p),onCancelQueue:s=>o.onCancelQueue(s),onClear:()=>o.onClear(),onToggleSetting:(s,p)=>o.onToggleSetting(s,p)},onDragEnd:s=>{n.setSettings({panelPosition:s}),o.onToggleSetting("panelPosition",s)}}),r)}function v(){r&&Be(null,r),i&&i.parentNode&&i.parentNode.removeChild(i),i=null,r=null}j(()=>{n.shouldShowFloating.value?f():v()}),j(()=>{n.settings.value.panelPosition,u()});let l=()=>{n.setFullscreen(!!(document.fullscreenElement||document.webkitFullscreenElement))};document.addEventListener("fullscreenchange",l),document.addEventListener("webkitfullscreenchange",l),window.addEventListener("resize",u),window.addEventListener("keydown",d=>{d.key==="Escape"&&n.expanded.value&&n.collapse()}),window.__VB_PANEL__={configure(d){o={...o,...d}},update(d,_){Array.isArray(d)&&n.setSessions(d),_&&n.setSettings(_)},expand(){n.dismissed.value=!1,n.expanded.value=!0}}})();})();
