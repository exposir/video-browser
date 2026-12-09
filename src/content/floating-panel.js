(()=>{var y,Rt,kt,R,xt,ut,At,at,Lt,St,wt,Se,J=Symbol.for("pv"),lt={},ct=[],Ce=/^m(i|n|o|s|text|space)$/,Ut=Array.isArray,Ct=ct.slice,H=Object.assign;function U(e){e&&e.parentNode&&e.remove()}function c(e,t,n){var o,r,i,a={},u=arguments.length;for(i in t)i=="key"?o=t[i]:i=="ref"&&typeof e!="function"?r=t[i]:a[i]=t[i];return u>2&&(a.children=u>3?Ct.call(arguments,2):n),Z(e,a,o,r,null)}function Z(e,t,n,o,r){var i={type:e,props:t,key:n,ref:o,__k:null,__:null,__b:0,__e:null,__c:null,constructor:J,__v:r||++Rt,__i:-1,__u:0};return!r&&y.vnode&&y.vnode(i),i}function I(e){return e.children}function W(e,t){this.props=e,this.context=t,this.__g=0}function z(e,t){if(t!=null){for(var n;t<e.__k.length;t++)if((n=e.__k[t])&&n.__e)return n.__e;if(typeof e.type!="function"||e.props.__P)return null}return e.__&&z(e.__,e.__i+1)}function It(e){(8&e.__g||(e.__g|=8,R.push(e),ut++))&&xt==y.debounceRendering||((xt=y.debounceRendering)||queueMicrotask)(Ht)}function Ht(){try{for(var e,t,n,o,r,i,a,u=1;R.length;)if(y.__k&&y.__k(),R.length>u&&R.sort(At),e=R.shift(),u=R.length,e&&8&e.__g&&(r=e.__P)&&(o=(t=e.__v).__e,i=[],a=[],(n=H({constructor:J},t)).__v=t.__v+1,y.vnode&&y.vnode(n),Mt(r,n,t,e.__n,r.namespaceURI,32&t.__u?[o]:null,i,o||z(t),32&t.__u,a),n.__v=t.__v,n.__.__k[n.__i]=n,Wt(i,n,a),t.__=t.__e=null,n.__e!=o))for(;(n=n.__)&&n.__c&&!n.props.__P;)n.__e=null,n.__k.some(function(f){return f&&(n.__e=f.__e)})}finally{(ut=R.length)&&(xt||queueMicrotask)(Ht)}}function zt(e,t,n,o,r,i,a,u,f,v,l){var p,d,s,h,k,m,x,_=o.__k||ct;for(Ut(t)||(t=[t]),f=Me(n,t,_,f,m=t.length),p=0;p<m;p++)(s=n.__k[p])!=null&&(d=~s.__i&&_[s.__i]||lt,s.__i=p,x=Mt(e,s,d,r,i,a,u,f,v,l),h=s.__e,(d.ref!=s.ref||8&d.__u)&&(d.ref&&Pt(d.ref,null,s,d),s.ref&&l.push(s.ref,s.__c||h,s)),k=k||h,!(4&s.__u)||s.__v&&f&&f==d.__e&&typeof s.type=="function"?typeof s.type=="function"&&x!==void 0?f=x:h&&(f=h.nextSibling):f=Vt(s,f,e,!d.__v),d.__&&(d.__=d.__e=null),s.__u&=-21);return n.__e=k,f}function Me(e,t,n,o,r){var i,a,u,f,v,l,p,d,s,h=n.length,k=h,m=0,x=0,_=e.__k=Array(r);for(i=0;i<r;i++)(a=t[i])!=null&&typeof a!="boolean"&&typeof a!="function"?(typeof a!="object"||a.constructor===String?a=_[i]=Z(null,a):Ut(a)?a=_[i]=Z(I,{children:a}):a.constructor===J&&a.__b?a=_[i]=Z(a.type,a.props,a.key,a.ref,a.__v):_[i]=a,f=i+m,a.__=e,a.__b=e.__b+1,u=null,~(v=a.__i=Pe(a,n,f,k))&&(k--,(u=n[v])&&(u.__u|=2)),u&&u.__v?(a.__u|=16,v==f-1?m--:v==f+1?m++:v!=f&&(v>f?m--:m++,x=1)):(~v||(r>h?m--:r<h&&m++),typeof a.type!="function"&&(a.__u|=4))):_[i]=null;if(x){for(l=[],p=[],i=0;i<r;i++)if((a=_[i])&&16&a.__u){for(m=0,d=l.length;m<d;)l[s=m+d>>1]<a.__i?m=s+1:d=s;l[m]=a.__i,p[i]=m+1}for(m=l.length;i--;)p[i]&&(p[i]==m?m--:_[i].__u|=4)}if(k)for(i=0;i<h;i++)!(u=n[i])||2&u.__u||(u.__e==o&&(o=z(u)),Et(u,u));return o}function Vt(e,t,n,o){var r,i,a,u,f;if(typeof e.type=="function"){if(e.props.__P)return t;if(r=e.__k)for(i=0;i<r.length;i++)(a=r[i])&&(a.__=e,t=Vt(a,t,n,!1));return t}for(t&&!t.parentNode&&(t=z(e))&&!t.parentNode&&(t=null),u=e.__e,f=t;f&&f.nodeType==8;)f=f.nextSibling;for(u!=f&&(!o&&n.moveBefore&&u.parentNode?n.moveBefore(u,t):n.insertBefore(u,t||null)),t=u;(t=t&&t.nextSibling)&&t.nodeType==8&&!t.data.startsWith("$s"););return t}function Pe(e,t,n,o){var r,i=e.key,a=e.type,u=t[n],f=u&&!(2&u.__u);if(u===null&&i==null||f&&i==u.key&&a==u.type)return n;if(o>(f?1:0)){for(r=n-1;r>=0;r--)if((u=t[r])&&!(2&u.__u)&&i==u.key&&a==u.type)return r;for(r=n+1;r<t.length;r++)if((u=t[r])&&!(2&u.__u)&&i==u.key&&a==u.type)return r}return-1}function jt(e,t,n){n==null&&(n=""),t[0]=="-"?e.setProperty(t,n):e[t]=n}function rt(e,t,n,o,r){var i,a;if(t=="style")if(typeof n=="string")e.style.cssText=n;else{if(typeof o=="string"&&(e.style.cssText=o=""),o)for(t in o)n&&t in n||jt(e.style,t);if(n)for(t in n)o&&n[t]===o[t]||jt(e.style,t,n[t])}else if(t[0]=="o"&&t[1]=="n")typeof n!="function"&&(n=null),(e.__e||(e.__e={}))[t]=n,n&&typeof o=="function"||(a=wt[t]||(wt[t]=Ee(t)),(e.__a||(e.__a={}))[t]=St,i=t!=(t=t.replace(Lt,"$1")),(t=t.slice(2))[0]<"a"&&(t=t.toLowerCase()),n?e.addEventListener(t,a,i):e.removeEventListener(t,a,i));else{if(r=="http://www.w3.org/2000/svg")t=t.replace(/xlink(H|:h)/,"h").replace(/sName$/,"s");else if(t!="width"&&t!="height"&&t!="href"&&t!="list"&&t!="form"&&t!="tabIndex"&&t!="download"&&t!="rowSpan"&&t!="colSpan"&&t!="role"&&t!="popover"&&t in e)try{return void(e[t]=n??"")}catch{}if(typeof n=="function")return;n==null||n===!1&&t[4]!="-"?e.removeAttribute(t):e.setAttribute(t,t=="popover"&&n==1?"":n)}}function Ee(e){return function(t){var n=this.__e;if(n){if(n=n[e],t[at]==null)t[at]=St++;else if(t[at]<this.__a[e])return;return n(y.event?y.event(t):t)}}}function Mt(e,t,n,o,r,i,a,u,f,v){var l,p,d,s,h,k,m,x,_,g,b,P,w,E,N,it,B,L,D=t.type;if(t.constructor!==J)return null;128&n.__u&&(f=32&n.__u,l=n.__c.__z)&&(t.__u|=f,p=i=[],l.nodeType==8?u=st(l,i):i.push(l),u=i[0]||u),(l=y.__b)&&l(t);t:if(typeof D=="function"){d=a.length;try{if(x=t.props,_=(l=D.prototype)&&l.render,g=(l=D.contextType)&&o[l.__c],b=l?g?g.props.value:l.__:o,(s=n.__c)?(t.__c=s,2&s.__g&&(s.__g|=1)):(_?t.__c=s=new D(x,b):(t.__c=s=new W(x,b),s.constructor=D,s.render=Te),g&&g.sub(s),s.state||(s.state={}),s.__n=o,s.__g|=8,s.__h=[],s.__k=[]),_&&(s.__s||(s.__s=s.state),D.getDerivedStateFromProps&&(s.__s==s.state&&(s.__s=H({},s.__s)),H(s.__s,D.getDerivedStateFromProps(x,s.__s)))),h=s.props,k=s.state,s.__v=t,n.__c){if(x!==h&&_&&!D.getDerivedStateFromProps&&s.componentWillReceiveProps&&s.componentWillReceiveProps(x,b),t.__v==n.__v&&!(8&s.__g)||!(4&s.__g)&&s.shouldComponentUpdate&&s.shouldComponentUpdate(x,s.__s,b)===!1){t.__v!=n.__v&&(s.props=x,s.state=s.__s,s.__g&=-9),t.__e=n.__e,t.__k=n.__k,t.__k.some(function($){$&&($.__=t)}),ct.push.apply(s.__h,s.__k),s.__k=[],s.__h.length&&a.push(s),u=z(n);break t}s.componentWillUpdate&&s.componentWillUpdate(x,s.__s,b),_&&s.componentDidUpdate&&s.__h.push(function(){s.componentDidUpdate(h,k,m)})}else _&&!D.getDerivedStateFromProps&&s.componentWillMount&&s.componentWillMount(),_&&s.componentDidMount&&s.__h.push(s.componentDidMount);s.context=b,s.props=x,s.__P=e,s.__g&=-5,P=y.__r,w=_?1:25;do s.__g&=-9,P&&P(t),l=s.render(s.props,s.state=s.__s,s.context);while(8&s.__g&&--w);_&&(ct.push.apply(s.__h,s.__k),s.__k=[]),s.state=s.__s,s.getChildContext&&(o=H({},o,s.getChildContext())),_&&n.__c&&s.getSnapshotBeforeUpdate&&(m=s.getSnapshotBeforeUpdate(h,k)),E=l&&l.type===I&&l.key==null?l.props.children:l,x.__P&&(l=u,r=(e=x.__P).namespaceURI,f=i=null,n.props&&n.props.__P!=e&&(n.__k.some(function($){$&&Et($,$)}),n.__k=null),u=n.__k&&z(n,0)),u=zt(e,E,t,n,o,r,i,a,u,f,v),x.__P&&(t.__e=null,u=l),t.__u&=-161,p&&p.some(U),s.__h.length&&a.push(s),1&s.__g&&(s.__g&=-4)}catch($){if(a.length=d,t.__v=null,f||i)if($&&$.then){if(t.__u|=128|f,i){for(~(B=i.indexOf(u||void 0))||(B=i.length);(L=i[B-1])&&L.nodeType==8;)B--;for(;B<i.length;B++)if(L=i[B])if(i[B]=null,N){if(L==it)break}else{if(L.nodeType!=8)break;L.data.startsWith("$s")&&(it=st(N=L))}}if(!N){for(;u&&u.nodeType==8&&u.nextSibling;)u=u.nextSibling;N=u}(l=st(N=t.__c.__z||(t.__c.__z=N)))?(t.__e=N,u=l):t.__e=u,u=u&&u.nextSibling}else i&&i.some(U);else t.__e=n.__e;t.__k||(t.__k=n.__k||[]),t.__k.some(function(Dt){Dt&&(Dt.__=t)}),$&&$.then||Ot(t),(l=n.__c)&&l.__v!=t&&((t.__c=l).__v=t),y.__e($,t,n)}}else u=t.__e=$e(n.__e,t,n,o,r,i,a,f,v,e);return(l=y.diffed)&&l(t),u}function st(e,t){if(e&&e.nodeType==8&&e.data.startsWith("$s"))for(var n=1;e=e.nextSibling;){if(e.nodeType==8){if(e.data.startsWith("$s"))n++;else if(e.data.startsWith("/$s")&&!--n)return e}t&&t.push(e)}}function Ot(e){e&&(e.__c&&(e.__c.__g|=4),e.__k&&e.__k.some(Ot))}function Wt(e,t,n){for(var o=0;o<n.length;)Pt(n[o++],n[o++],n[o++]);y.__c&&y.__c(t,e),e.some(function(r){try{e=r.__h,r.__h=[],e.some(function(i){i.call(r)})}catch(i){y.__e(i,r.__v)}})}function $e(e,t,n,o,r,i,a,u,f,v){var l,p,d,s,h,k,m,x,_=n.props||lt,g=t.props,b=t.type;if(b=="svg"?r="http://www.w3.org/2000/svg":b=="math"?r="http://www.w3.org/1998/Math/MathML":r||(r="http://www.w3.org/1999/xhtml"),i){for(l=0;l<i.length;l++)if((h=i[l])&&(b?h.localName==b:h.nodeType==3)){e=h,i[l]=null;break}}if(!e){if(x=v.ownerDocument||document,!b)return x.createTextNode(g);e=x.createElementNS(r,b,g.is?g:v),u&&(y.__m&&y.__m(t,i),u=!1),i=null}if(b){if(v=b=="template"&&e.content||e,i=b=="textarea"&&g.defaultValue!=null?null:i&&Ct.call(v.childNodes),!u&&i)for(_={},l=0;l<e.attributes.length;l++)_[(h=e.attributes[l]).name]=h.value;for(l in _)h=_[l],l=="dangerouslySetInnerHTML"?d=h:l=="children"||l in g||l=="value"&&"defaultValue"in g||l=="checked"&&"defaultChecked"in g||rt(e,l,null,h,r);for(l in g)h=g[l],l=="children"?s=h:l=="dangerouslySetInnerHTML"?p=h:l=="value"?k=h:l=="checked"?m=h:u&&typeof h!="function"||_[l]===h||rt(e,l,h,_[l],r);p?(u||d&&(p.__html==d.__html||p.__html==e.innerHTML)||(e.innerHTML=p.__html),t.__k=[]):(d&&(e.textContent=""),(b=="foreignObject"||r=="http://www.w3.org/1998/Math/MathML"&&Ce.test(b))&&(r="http://www.w3.org/1999/xhtml"),zt(v,s,t,n,o,r,i,a,i?i[0]:n.__k&&z(n,0),u,f),i&&i.some(U)),u&&b!="textarea"||(l="value",b=="progress"&&k==null?e.removeAttribute(l):k==null||k===e[l]&&(b!="progress"||k)||rt(e,l,k,_[l],r),l="checked",m!=null&&m!=e[l]&&rt(e,l,m,_[l],r))}else _===g||u&&e.data==g||(e.data=g);return e}function Pt(e,t,n,o){try{typeof e=="function"?t?t.__x=e(t)||1:o&&(o=o.__c||o.__e)&&(t=o.__x)&&(o.__x=null,typeof t=="function"?t():e(null)):e.current=t}catch(r){y.__e(r,n)}}function Et(e,t,n){var o,r,i,a;if(y.unmount&&y.unmount(e),!(o=e.ref)||o.current&&o.current!=e.__e||Pt(o,null,t,e),o=e.__c){if(o.componentWillUnmount)try{o.componentWillUnmount()}catch(u){y.__e(u,t)}o.__P=o.__n=null}if(o=e.__k)for(a=0;a<o.length;a++)o[a]&&Et(o[a],t,typeof e.type!="function"||n&&!e.props.__P);n||((o=e.__c)&&(o=o.__z)&&(r=st(o,i=[]))&&(o==e.__e&&i.some(U),U(r),U(o)),U(e.__e)),e.__e=e.__c=e.__=null}function Te(e,t,n){return this.constructor(e,n)}function $t(e,t){var n,o,r,i;y.__&&y.__(e,t),t.nodeType==9&&(t=t.documentElement),o=(n=e&&32&e.__u)?null:t.__k,t.__k=Z(I,{children:[e]}),r=[],i=[],Mt(t,t.__k,o||lt,lt,t.namespaceURI,o?null:t.firstChild?Ct.call(t.childNodes):null,r,o?o.__e:t.firstChild,n,i),Wt(r,t.__k,i),t.__k.props.children=null}y={__e:function(e,t,n,o){for(var r,i,a;t=t.__;)if((r=t.__c)&&(t=r.__v)&&!(1&r.__g)){r.__g|=4;try{if((a=(i=r.constructor)&&i.getDerivedStateFromError)&&r.setState(i.getDerivedStateFromError(e)),r.componentDidCatch&&(r.componentDidCatch(e,o||{}),a=1),a&&8&r.__g)return void(r.__g|=2)}catch(u){e=u}}throw ut=0,e}},Rt=0,kt=function(e){return e!=null&&e.constructor===J},W.prototype.setState=function(e,t){var n=this.__s;n&&n!=this.state||(n=this.__s=H({},this.state)),typeof e=="function"&&(e=e(H({},n),this.props)),e&&(H(n,e),this.__v&&(t&&this.__k.push(t),It(this)))},W.prototype.forceUpdate=function(e){this.__v&&(this.__g|=4,e&&this.__h.push(e),It(this))},W.prototype.render=I,R=[],ut=0,At=function(e,t){return e.__v.__b-t.__v.__b},at=Symbol(),Lt=/(PointerCapture)$|Capture$/i,St=0,wt={},Se=0;var Qt,q,qt,Be=Object.is,Tt=0,te=[],ft=[],M=y,Yt=M.__r,Xt=M.diffed,Gt=M.__c,Kt=M.unmount;function Fe(e){var t=Qt++;M.__h&&M.__h(q,t,Tt||e),Tt=0;var n=q.__H||(q.__H={__:[],__h:[]});return n.__[t]||(n.__[t]={})}function Y(e){return Tt=5,_t(function(){return{current:e}},[])}function _t(e,t){var n=Fe(7);return Ie(n.__H,t)&&(n.__=e(),n.__H=t),n.__}function ee(e){for(var t,n=[],o=function(){try{Q(t)}catch(r){e?M.__e(r,{__:(t=t.__P)&&t.__v}):(t.__c=function(){throw r},n.push(t))}};t=ft.shift();)o();ft=n}function Ne(){var e;do for(ee(1);e=te.shift();){var t=e.__H;if(e.__P&&t)try{t.__h.some(Q),t.__h.some(Bt),t.__h=[]}catch(n){t.__h=[],M.__e(n,e.__v)}}while(ft.length)}M.__k=ee,M.__r=function(e){Yt&&Yt(e);var t=e.__c,n=t.__H;n&&(q==t?t.__h=[]:(n.__h.some(Q),n.__h.some(Bt)),n.__h=[],n.__.some(function(o){o.__N&&(o.__=o.__N),o.u=o.__N=void 0})),q=t,Qt=0},M.diffed=function(e){Xt&&Xt(e);var t=e.__c;t&&t.__H&&(t.__H.__h.length&&Jt(te.push(t)),t.__H.__.some(function(n){n.u&&(n.__H=n.u)})),q=null},M.__c=function(e,t){t.some(function(n){try{n.__h.some(Q),n.__h=n.__h.filter(function(o){return!o.__||Bt(o)})}catch(o){n.__h=[function(){throw o}]}}),Gt&&Gt(e,t)},M.unmount=function(e){Kt&&Kt(e);var t,n,o=e.__c;o&&o.__H&&(o.__H.__.some(function(r){try{if(r.__P&&r.__c){if(n===void 0){for(n=e.__;n&&(!n.__c||!n.__c.__P);)n=n.__;n=n&&n.__c}r.__P=n,Jt(ft.push(r))}else Q(r)}catch(i){t=i}}),o.__H=void 0,t&&M.__e(t,o.__v))};var Zt=typeof requestAnimationFrame=="function";function De(e){var t=function(){clearTimeout(n),Zt&&cancelAnimationFrame(o),setTimeout(e)},n=setTimeout(t,35),o=Zt&&requestAnimationFrame(t)}function Jt(e){e!=1&&qt==M.requestAnimationFrame||((qt=M.requestAnimationFrame)||De)(Ne)}function Q(e){var t=e.__c;typeof t=="function"&&(e.__c=void 0,t())}function Bt(e){e.__c=e.__()}function Ie(e,t){return!e||e.length!=t.length||t.some(function(n,o){return!Be(n,e[o])})}var je=Symbol.for("preact-signals");function ht(){if(j>1)j--;else{var e,t=!1;for((function(){var r=pt;for(pt=void 0;r!==void 0;){var i=r.S;if(i.v===r.v)for(var a=i.t;a!==void 0;a=a.x)a.i===r.i&&(a.i=i.i);r=r.o}})();et!==void 0;){var n=et;for(et=void 0,dt++;n!==void 0;){var o=n.u;if(n.u=void 0,n.f&=-3,!(8&n.f)&&oe(n))try{n.c()}catch(r){t||(e=r,t=!0)}n=o}}if(dt=0,j--,t)throw e}}function X(e){if(j>0)return e();Ft=++Re,j++;try{return e()}finally{ht()}}var tt,S=void 0;function nt(e){var t=S,n=tt;S=void 0,tt=void 0;try{return e()}finally{S=t,tt=n}}var et=void 0,j=0,dt=0,Re=0,Ft=0,pt=void 0,vt=0;function ne(e){if(S!==void 0){var t=e.n;if(t===void 0||t.t!==S)return t={i:0,S:e,p:S.s,n:void 0,t:S,e:void 0,x:void 0,r:t},S.s!==void 0&&(S.s.n=t),S.s=t,e.n=t,32&S.f&&e.S(t),t;if(t.i===-1)return t.i=0,t.n!==void 0&&(t.n.p=t.p,t.p!==void 0&&(t.p.n=t.n),t.p=S.s,t.n=void 0,S.s.n=t,S.s=t),t}}function C(e,t){this.v=e,this.i=0,this.n=void 0,this.t=void 0,this.l=0,this.W=t?.watched,this.Z=t?.unwatched,this.name=t?.name}C.prototype.brand=je;C.prototype.h=function(){return!0};C.prototype.S=function(e){var t=this,n=this.t;n!==e&&e.e===void 0&&(e.x=n,this.t=e,n!==void 0?n.e=e:nt(function(){var o;(o=t.W)==null||o.call(t)}))};C.prototype.U=function(e){var t=this;if(this.t!==void 0){var n=e.e,o=e.x;n!==void 0&&(n.x=o,e.e=void 0),o!==void 0&&(o.e=n,e.x=void 0),e===this.t&&(this.t=o,o===void 0&&nt(function(){var r;(r=t.Z)==null||r.call(t)}))}};C.prototype.subscribe=function(e){var t=this;return F(function(){var n=t.value;nt(function(){return e(n)})},{name:"sub"})};C.prototype.valueOf=function(){return this.value};C.prototype.toString=function(){return this.value+""};C.prototype.toJSON=function(){return this.value};C.prototype.peek=function(){var e=this;return nt(function(){return e.value})};Object.defineProperty(C.prototype,"value",{get:function(){var e=ne(this);return e!==void 0&&(e.i=this.i),this.v},set:function(e){if(e!==this.v){if(dt>100)throw new Error("Cycle detected");(function(n){j!==0&&dt===0&&n.l!==Ft&&(n.l=Ft,pt={S:n,v:n.v,i:n.i,o:pt})})(this),this.v=e,this.i++,vt++,j++;try{for(var t=this.t;t!==void 0;t=t.x)t.t.N()}finally{ht()}}}});function T(e,t){return new C(e,t)}function oe(e){for(var t=e.s;t!==void 0;t=t.n)if(t.S.i!==t.i||!t.S.h()||t.S.i!==t.i)return!0;return!1}function ie(e){for(var t=e.s;t!==void 0;t=t.n){var n=t.S.n;if(n!==void 0&&(t.r=n),t.S.n=t,t.i=-1,t.n===void 0){e.s=t;break}}}function re(e){for(var t=e.s,n=void 0;t!==void 0;){var o=t.p;t.i===-1?(t.S.U(t),o!==void 0&&(o.n=t.n),t.n!==void 0&&(t.n.p=o)):n=t,t.S.n=t.r,t.r!==void 0&&(t.r=void 0),t=o}e.s=n}function V(e,t){C.call(this,void 0,t),this.x=e,this.s=void 0,this.g=vt-1,this.f=4}V.prototype=new C;V.prototype.h=function(){if(this.f&=-3,1&this.f)return!1;if((36&this.f)==32||(this.f&=-5,this.g===vt))return!0;if(this.g=vt,this.f|=1,this.i>0&&!oe(this))return this.f&=-2,!0;var e=S;try{ie(this),S=this;var t=this.x();(16&this.f||this.v!==t||this.i===0)&&(this.v=t,this.f&=-17,this.i++)}catch(n){this.v=n,this.f|=16,this.i++}return S=e,re(this),this.f&=-2,!0};V.prototype.S=function(e){if(this.t===void 0){this.f|=36;for(var t=this.s;t!==void 0;t=t.n)t.S.S(t)}C.prototype.S.call(this,e)};V.prototype.U=function(e){if(this.t!==void 0&&(C.prototype.U.call(this,e),this.t===void 0)){this.f&=-33;for(var t=this.s;t!==void 0;t=t.n)t.S.U(t)}};V.prototype.N=function(){if(!(2&this.f)){this.f|=6;for(var e=this.t;e!==void 0;e=e.x)e.t.N()}};Object.defineProperty(V.prototype,"value",{get:function(){if(1&this.f)throw new Error("Cycle detected");var e=ne(this);if(this.h(),e!==void 0&&(e.i=this.i),16&this.f)throw this.v;return this.v}});function A(e,t){return new V(e,t)}function ae(e){var t=e.j;if(e.j=void 0,typeof t=="function"){j++;var n=S;S=void 0;try{t()}catch(o){throw e.f&=-2,e.f|=8,Nt(e),o}finally{S=n,ht()}}}function Nt(e){for(var t=e.s;t!==void 0;t=t.n)t.S.U(t);e.x=void 0,e.s=void 0,ae(e)}function Ae(e){if(S!==this)throw new Error("Out-of-order effect");re(this),S=e,this.f&=-2;try{8&this.f&&Nt(this)}finally{ht()}}function G(e,t){this.x=e,this.j=void 0,this.s=void 0,this.u=void 0,this.f=32,this.name=t?.name,tt&&tt.push(this)}G.prototype.c=function(){var e=this.S();try{if(8&this.f||this.x===void 0)return;var t=this.x();typeof t=="function"&&(this.j=t)}finally{e()}};G.prototype.S=function(){if(1&this.f)throw new Error("Cycle detected");this.f|=1,this.f&=-9,ae(this),ie(this),j++;var e=S;return S=this,Ae.bind(this,e)};G.prototype.N=function(){2&this.f||(this.f|=2,this.u=et,et=this)};G.prototype.d=function(){this.f|=8,1&this.f||Nt(this)};G.prototype.dispose=function(){this.d()};function F(e,t){var n=new G(e,t);try{n.c()}catch(r){throw n.d(),r}var o=n.d.bind(n);return o[Symbol.dispose]=o,o}var se,bt,gt,Le=typeof window<"u"&&!!window.__PREACT_SIGNALS_DEVTOOLS__;var ue=[];F(function(){se=this.N})();function K(e,t){y[e]=t.bind(null,y[e]||function(){})}function ot(e){if(gt){var t=gt;gt=void 0,t()}gt=e&&e.S()}function le(e){var t=this,n=e.data,o=He(n);o.name="ReactiveDom",o.value=n;var r=_t(function(){for(var u=t,f=t.__v;f=f.__;)if(f.__c){f.__c.__$f|=4;break}var v=A(function(){var s=o.value.value;return s===0?0:s===!0?"":s||""}),l=A(function(){return!Array.isArray(v.value)&&!kt(v.value)}),p=F(function(){if(this.N=ce,l.value){var s=v.value;u.__v&&u.__v.__e&&u.__v.__e.nodeType===3&&(u.__v.__e.data=s)}}),d=t.__$u.d;return t.__$u.d=function(){p(),d.call(this)},[l,v]},[]),i=r[0],a=r[1];return i.value?a.peek():a.value}le.displayName="ReactiveTextNode";Object.defineProperties(C.prototype,{constructor:{configurable:!0,value:c(I,null).constructor},type:{configurable:!0,value:le},props:{configurable:!0,get:function(){var e=this;return{data:{get value(){return e.value}}}}},__b:{configurable:!0,value:1}});K("__b",function(e,t){if(ot(),bt=void 0,typeof t.type=="string"){var n,o=t.props;for(var r in o)if(r!=="children"){var i=o[r];i instanceof C&&(n||(t.__np=n={}),n[r]=i,o[r]=i.peek())}}e(t)});K("__r",function(e,t){if(e(t),t.type!==I){ot();var n,o=t.__c;o&&(o.__$f&=-2,(n=o.__$u)===void 0&&(o.__$u=n=(function(r,i){var a;return F(function(){a=this},{name:i}),a.c=r,a})((function(r){return function(){var i;Le&&((i=this.y)==null||i.call(this)),r.__$f|=1,r.setState({})}})(o),typeof t.type=="function"?t.type.displayName||t.type.name:""))),bt=o,ot(n)}});K("__e",function(e,t,n,o){ot(),bt=void 0,e(t,n,o)});K("diffed",function(e,t){ot(),bt=void 0;var n;if(typeof t.type=="string"&&(n=t.__e)){var o=t.__np,r=t.props,i=n.U;if(i)for(var a in i){var u=i[a];u===void 0||o&&a in o||(u.d(),i[a]=void 0)}if(o){i||(i={},n.U=i);for(var f in o){var v=i[f],l=o[f];v===void 0?(v=Ue(n,f,l,r),i[f]=v):v.o(l,r)}}}e(t)});function Ue(e,t,n,o){var r=t in e&&e.ownerSVGElement===void 0,i=T(n);return{o:function(a,u){i.value=a,o=u},d:F(function(){this.N=ce;var a=i.value.value;o[t]!==a&&(o[t]=a,r?e[t]=a:a!=null&&(a!==!1||t[4]==="-")?e.setAttribute(t,a):e.removeAttribute(t))})}}K("unmount",function(e,t){if(typeof t.type=="string"){var n=t.__e;if(n){var o=n.U;if(o){n.U=void 0;for(var r in o){var i=o[r];i&&i.d()}}}var a=t.__np;if(a){var u=t.props;for(var f in a)u[f]=a[f]}t.__np=void 0}else{var v=t.__c;if(v){v.__$f|=8;var l=v.__$u;l&&(v.__$u=void 0,l.d())}}e(t)});K("__h",function(e,t,n,o){o<3&&(t.__$f|=2),e(t,n,o)});W.prototype.shouldComponentUpdate=function(e,t){if(this.__R)return!0;var n=this.__$u,o=n&&n.s!==void 0;for(var r in t)return!0;if(this.__f||typeof this.u=="boolean"&&this.u===!0){var i=2&this.__$f;if(!(o||i||4&this.__$f)||1&this.__$f)return!0}else if(!(o||4&this.__$f)||3&this.__$f)return!0;for(var a in e)if(a!=="__source"&&e[a]!==this.props[a])return!0;for(var u in this.props)if(!(u in e))return!0;return!1};function He(e,t){return _t(function(){return T(e,t)},[])}var ze=function(e){queueMicrotask(function(){queueMicrotask(e)})};function Ve(){X(function(){for(var e;e=ue.shift();)se.call(e)})}function ce(){ue.push(this)===1&&(y.requestAnimationFrame||ze)(Ve)}function fe(e={}){let t=T([]),n=T({autoSave:!1,autoMuxFmp4:!0,showFloatingPanel:!0,maxMemoryMB:512,panelPosition:null,...e}),o=T(!1),r=T(!1),i=T(!1),a=T(""),u=T({}),f=null,v=A(()=>t.value.filter(w=>!w.drmProtected)),l=A(()=>v.value[0]||null),p=A(()=>!!n.value.showFloatingPanel&&!r.value&&!i.value&&v.value.length>0);function d(w){if(!Array.isArray(w))return;let E=t.value.length;X(()=>{r.value&&w.length>E&&(r.value=!1),t.value=w})}function s(w){w&&(n.value={...n.value,...w})}function h(w,E){u.value={...u.value,[w]:E}}function k(w){let E=u.value[w.id];return typeof E=="string"?E:w.title||"\u672A\u547D\u540D\u89C6\u9891"}function m(){u.value={}}function x(w,E=2600){a.value=w,f&&clearTimeout(f),f=setTimeout(()=>{a.value="",f=null},E),f&&typeof f.unref=="function"&&f.unref()}function _(){o.value=!o.value}function g(){o.value=!1}function b(){X(()=>{r.value=!0,o.value=!1})}function P(w){i.value=!!w}return{sessions:t,settings:n,expanded:o,dismissed:r,isFullscreen:i,toast:a,draftNames:u,capturableSessions:v,primarySession:l,shouldShowFloating:p,setSessions:d,setSettings:s,setDraftName:h,getEffectiveName:k,clearDrafts:m,showToast:x,toggleExpanded:_,collapse:g,dismiss:b,setFullscreen:P}}function mt(e){if(!e||e<=0)return"0 B";let t=["B","KB","MB","GB"],n=0,o=e;for(;o>=1024&&n<t.length-1;)o/=1024,n++;return`${o.toFixed(o>=100||n===0?0:1)} ${t[n]}`}function _e(e){if(!e||!Number.isFinite(e)||e<=0)return"--:--";let t=Math.floor(e),n=Math.floor(t/3600),o=Math.floor(t%3600/60),r=t%60,i=String(o).padStart(2,"0"),a=String(r).padStart(2,"0");return n>0?`${n}:${i}:${a}`:`${i}:${a}`}function de(e){if(!e||e.type==="direct")return".mp4";let n=(e.tracks||[]).filter(i=>i.totalBytes>0);return n.length===0||n.every(i=>i.isFmp4)?".mp4":n.some(i=>(i.mimeType||"").toLowerCase().includes("webm"))?".webm":".mp4"}function pe(e){let n=(e&&e.tracks||[]).filter(r=>r.totalBytes>0);if(n.length===0)return e?.type==="direct"?"\u76F4\u94FE MP4":"MSE \u6D41";let o=[...new Set(n.map(r=>r.kind).filter(r=>r!=="unknown"))];return o.includes("video")&&o.includes("audio")?"\u97F3\u89C6\u9891\u53CC\u8F68":o.includes("video")?"\u89C6\u9891\u8F68":o.includes("audio")?"\u97F3\u9891\u8F68":"MSE \u6D41"}function ve({size:e=12}){return c("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M4.5 3.2L12.8 8L4.5 12.8V3.2Z",fill:"currentColor"}))}function yt({size:e=14}){return c("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M8 2.5V10.5M8 10.5L4.8 7.3M8 10.5L11.2 7.3M2.8 12.8H13.2",stroke:"currentColor","stroke-width":"1.75","stroke-linecap":"round","stroke-linejoin":"round"}))}function O({size:e=14}){return c("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M3.2 8.4L6.5 11.6L12.8 4.6",stroke:"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round"}))}function he({size:e=13}){return c("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M4.2 4.2L11.8 11.8M11.8 4.2L4.2 11.8",stroke:"currentColor","stroke-width":"1.75","stroke-linecap":"round"}))}function ge({size:e=14}){return c("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M4 6.2L8 10.2L12 6.2",stroke:"currentColor","stroke-width":"1.75","stroke-linecap":"round","stroke-linejoin":"round"}))}function be({size:e=13}){return c("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M3 4.5H13M5.8 4.5V3.2C5.8 2.8 6.1 2.5 6.5 2.5H9.5C9.9 2.5 10.2 2.8 10.2 3.2V4.5M11.8 4.5L11.2 12.6C11.1 13.1 10.7 13.5 10.2 13.5H5.8C5.3 13.5 4.9 13.1 4.8 12.6L4.2 4.5",stroke:"currentColor","stroke-width":"1.5","stroke-linecap":"round","stroke-linejoin":"round"}))}function me({size:e=12}){return c("svg",{width:e,height:e,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M8 2L13 4V8.2C13 11.2 10.9 13.4 8 14.2C5.1 13.4 3 11.2 3 8.2V4L8 2Z",stroke:"currentColor","stroke-width":"1.6","stroke-linejoin":"round"}))}function ye({percent:e=0,ready:t=!1,saved:n=!1,size:o=26}){let i=(o-2.5)/2,a=2*Math.PI*i,u=Math.min(100,Math.max(0,e)),f=a*(1-u/100),v=n||t;return c("div",{class:`vb-ring ${v?"is-done":""}`,style:{width:`${o}px`,height:`${o}px`}},c("svg",{width:o,height:o,viewBox:`0 0 ${o} ${o}`},c("circle",{class:"vb-ring-track",cx:o/2,cy:o/2,r:i,"stroke-width":2.5,fill:"none"}),c("circle",{class:"vb-ring-fill",cx:o/2,cy:o/2,r:i,"stroke-width":2.5,fill:"none","stroke-dasharray":a,"stroke-dashoffset":f,"stroke-linecap":"round"})),c("span",{class:"vb-ring-center"},v?c(O,{size:12}):c("span",{class:"vb-ring-pct"},u)))}function xe({session:e,filenameValue:t,onFilenameChange:n,onSave:o,editable:r=!0}){let i=Y(null),a=Math.min(100,Math.round((e.bufferedRatio||0)*100)),u=!!(e.ended||a>=98),f=de(e),v=pe(e),l=d=>{d&&d.stopPropagation();let h=((i.current?i.current.value:t)||e.title||"").trim();o(e.id,{customFilename:h})},p=d=>{d.stopPropagation(),d.key==="Enter"&&!e.drmProtected?l():d.key==="Escape"&&d.target.blur()};return c("div",{class:`vb-card ${e.drmProtected?"is-drm":""}`},r&&!e.drmProtected?c("div",{class:"vb-input-wrap"},c("input",{ref:i,class:"vb-name-input",type:"text","data-role":"filename-input","data-session-id":e.id,value:t,placeholder:"\u8F93\u5165\u4FDD\u5B58\u6587\u4EF6\u540D",onInput:d=>n(e.id,d.currentTarget.value),onKeyDown:p,onClick:d=>d.stopPropagation()}),c("span",{class:"vb-ext-badge"},f)):c("div",{class:"vb-card-title",title:e.title||""},e.title||"\u672A\u547D\u540D\u89C6\u9891"),c("div",{class:"vb-meta"},c("span",{class:"vb-tag"},v),e.totalBytes>0&&c("span",{class:"vb-tag"},mt(e.totalBytes)),e.duration>0&&c("span",{class:"vb-tag"},_e(e.duration)),e.drmProtected&&c("span",{class:"vb-tag is-warn"},c(me,{size:11})," DRM \u53D7\u4FDD\u62A4 \xB7 \u8DF3\u8FC7"),!e.drmProtected&&e.memoryCapped&&c("span",{class:"vb-tag is-warn"},"\u5DF2\u8FBE\u5185\u5B58\u4E0A\u9650"),!e.drmProtected&&e.saved&&c("span",{class:"vb-tag is-ready"},"\u5DF2\u4FDD\u5B58")),!e.drmProtected&&c(I,null,c("div",{class:"vb-bar-track"},c("div",{class:`vb-bar-fill ${u||e.saved?"is-done":""}`,style:{width:`${a}%`}})),c("div",{class:"vb-card-foot"},c("span",{class:"vb-status"},e.memoryCapped?"\u5DF2\u505C\u6B62\u7EE7\u7EED\u7F13\u51B2 \xB7 \u53EF\u4FDD\u5B58\u5F53\u524D\u7247\u6BB5":e.ended?"\u64AD\u653E\u5B8C\u6210 \xB7 \u53EF\u4FDD\u5B58":a>=98?"\u5DF2\u5B8C\u6574\u7F13\u5B58":`\u5DF2\u7F13\u51B2 ${a}%`),c("button",{type:"button",class:`vb-primary-btn ${e.saved?"is-saved":""}`,"data-action":"save-session","data-session-id":e.id,disabled:!!e.saving,onClick:l},e.saved?c(O,{size:13}):c(yt,{size:13}),c("span",null,e.saving?"\u4FDD\u5B58\u4E2D...":e.saved?"\u5DF2\u4FDD\u5B58 \xB7 \u518D\u5B58\u4E00\u4EFD":"\u4FDD\u5B58\u5230\u672C\u5730")))))}function we({store:e,actions:t,onDragEnd:n}){let o=Y(null),r=Y({dragging:!1,moved:!1,justDragged:!1,startX:0,startY:0,startRight:20,startBottom:20});if(!e.shouldShowFloating.value)return null;let i=e.capturableSessions.value,a=e.primarySession.value;if(!a)return null;let u=e.expanded.value,f=e.toast.value,v=e.settings.value,l=Math.min(100,Math.round((a.bufferedRatio||0)*100)),p=!!(a.ended||l>=98),d=a.totalBytes>0?mt(a.totalBytes):"\u76F4\u94FE\u89C6\u9891",s=(_,g={})=>{let b=e.sessions.value.find(w=>w.id===_),P=g.customFilename||(b?e.getEffectiveName(b):"\u89C6\u9891");t.onSave(_,g),e.showToast(`\u5DF2\u5F00\u59CB\u4FDD\u5B58\uFF1A${P}`)},h=_=>{if(_.target.closest("button"))return;let g=o.current?.getRootNode()?.host;if(!g)return;let b=r.current;b.dragging=!0,b.moved=!1,b.startX=_.clientX,b.startY=_.clientY,b.startRight=parseInt(g.style.right||"20",10)||20,b.startBottom=parseInt(g.style.bottom||"20",10)||20;try{o.current.setPointerCapture(_.pointerId)}catch{}},k=_=>{let g=r.current;if(!g.dragging)return;let b=_.clientX-g.startX,P=_.clientY-g.startY;if((Math.abs(b)>4||Math.abs(P)>4)&&(g.moved=!0),!g.moved)return;let w=o.current?.getRootNode()?.host;if(!w)return;let E=Math.max(16,window.innerWidth-220),N=Math.max(16,window.innerHeight-64),it=Math.min(Math.max(12,Math.round(g.startRight-b)),E),B=Math.min(Math.max(12,Math.round(g.startBottom-P)),N);w.style.right=`${it}px`,w.style.bottom=`${B}px`},m=_=>{let g=r.current;if(g.dragging){g.dragging=!1;try{o.current?.releasePointerCapture(_.pointerId)}catch{}if(g.moved){let b=o.current?.getRootNode()?.host;if(b){let P=parseInt(b.style.right||"20",10)||20,w=parseInt(b.style.bottom||"20",10)||20;n({right:P,bottom:w})}g.justDragged=!0,setTimeout(()=>{g.justDragged=!1},90)}}},x=()=>{r.current.justDragged||e.toggleExpanded()};return c("div",{class:"vb-wrap"},f&&c("div",{class:"vb-toast",role:"status"},c(O,{size:13}),c("span",null,f)),u&&c("div",{class:"vb-panel",role:"dialog","aria-label":"Video Browser"},c("div",{class:"vb-panel-header"},c("div",{class:"vb-brand"},c("span",{class:"vb-brand-icon"},c(ve,{size:11})),c("span",{class:"vb-brand-title"},"Video Browser"),c("span",{class:"vb-count-badge"},i.length)),c("div",{class:"vb-header-actions"},c("button",{type:"button",class:"vb-icon-btn",title:"\u6E05\u7A7A\u5F53\u524D\u9875\u8BB0\u5F55",onClick:_=>{_.stopPropagation(),e.clearDrafts(),t.onClear()}},c(be,{size:13}),c("span",null,"\u6E05\u7A7A")),c("button",{type:"button",class:"vb-icon-btn",title:"\u6536\u8D77\u9762\u677F (Esc)",onClick:_=>{_.stopPropagation(),e.collapse()}},c(ge,{size:14})))),c("div",{class:"vb-list"},e.sessions.value.map(_=>c(xe,{key:_.id,session:_,filenameValue:e.getEffectiveName(_),onFilenameChange:(g,b)=>e.setDraftName(g,b),onSave:s,editable:!0}))),c("div",{class:"vb-panel-footer"},c("label",{class:"vb-switch-row"},c("input",{type:"checkbox",class:"vb-switch-input",checked:!!v.autoSave,onChange:_=>t.onToggleSetting("autoSave",_.currentTarget.checked)}),c("span",{class:"vb-switch-track"}),c("span",null,"\u7F13\u5B58\u5B8C\u81EA\u52A8\u4E0B\u8F7D")),c("span",{class:"vb-foot-hint"},"\u5355\u6E90\u96F6\u91CD\u590D \xB7 \u62D6\u62FD\u80F6\u56CA"))),c("div",{ref:o,class:`vb-pill ${u?"is-open":""}`,"data-action":"toggle-panel",onClick:x,onPointerDown:h,onPointerMove:k,onPointerUp:m,onPointerCancel:m},c(ye,{percent:l,ready:p,saved:!!a.saved,size:28}),c("div",{class:"vb-pill-text"},c("span",{class:"vb-pill-main"},a.saved?"\u5DF2\u4FDD\u5B58\u5230\u672C\u5730":p?"\u89C6\u9891\u5DF2\u5C31\u7EEA":`\u6B63\u5728\u7F13\u51B2 ${l}%`),c("span",{class:"vb-pill-sub"},i.length>1?`${d} \xB7 \u5171 ${i.length} \u4E2A`:d)),c("button",{type:"button",class:`vb-pill-dl ${a.saved?"is-saved":""}`,"data-action":"quick-save",disabled:!!a.saving,onClick:_=>{_.stopPropagation();let g=(e.draftNames.value[a.id]||"").trim();s(a.id,{customFilename:g||void 0})}},a.saved?c(O,{size:12}):c(yt,{size:12}),c("span",null,a.saving?"\u4FDD\u5B58\u4E2D":a.saved?"\u5DF2\u4FDD\u5B58":"\u4E0B\u8F7D")),c("button",{type:"button",class:"vb-pill-close",title:"\u672C\u6B21\u9690\u85CF\u60AC\u6D6E\u6761","aria-label":"\u9690\u85CF",onClick:_=>{_.stopPropagation(),e.dismiss()}},c(he,{size:12}))))}var ke=`:host {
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
`;(function(){"use strict";if(window!==window.top||window.__VB_PANEL__)return;let t="video-browser-floating-root",n=fe(),o={onSave:()=>{},onClear:()=>{},onToggleSetting:()=>{}},r=null,i=null;function a(p){let d=p&&typeof p.right=="number"?p.right:20,s=p&&typeof p.bottom=="number"?p.bottom:20,h=Math.max(16,window.innerWidth-220),k=Math.max(16,window.innerHeight-64);return{right:Math.min(Math.max(12,Math.round(d)),h),bottom:Math.min(Math.max(12,Math.round(s)),k)}}function u(){if(!r)return;let p=a(n.settings.value.panelPosition);r.style.right=`${p.right}px`,r.style.bottom=`${p.bottom}px`}function f(){if(r&&document.documentElement.contains(r)){u();return}if(!document.documentElement)return;r=document.createElement("div"),r.id=t;let p=r.attachShadow({mode:"open"}),d=document.createElement("style");d.textContent=ke,i=document.createElement("div"),p.appendChild(d),p.appendChild(i),document.documentElement.appendChild(r),u(),$t(c(we,{store:n,actions:{onSave:(s,h)=>o.onSave(s,h),onClear:()=>o.onClear(),onToggleSetting:(s,h)=>o.onToggleSetting(s,h)},onDragEnd:s=>{n.setSettings({panelPosition:s}),o.onToggleSetting("panelPosition",s)}}),i)}function v(){i&&$t(null,i),r&&r.parentNode&&r.parentNode.removeChild(r),r=null,i=null}F(()=>{n.shouldShowFloating.value?f():v()}),F(()=>{n.settings.value.panelPosition,u()});let l=()=>{n.setFullscreen(!!(document.fullscreenElement||document.webkitFullscreenElement))};document.addEventListener("fullscreenchange",l),document.addEventListener("webkitfullscreenchange",l),window.addEventListener("resize",u),window.addEventListener("keydown",p=>{p.key==="Escape"&&n.expanded.value&&n.collapse()}),window.__VB_PANEL__={configure(p){o={...o,...p}},update(p,d){Array.isArray(p)&&n.setSessions(p),d&&n.setSettings(d)},expand(){n.dismissed.value=!1,n.expanded.value=!0}}})();})();
