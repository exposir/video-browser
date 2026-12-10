(()=>{var w,Ut,$t,z,Mt,vt,qt,pt,Vt,Bt,Tt,De,ot=Symbol.for("pv"),bt={},gt=[],Ee=/^m(i|n|o|s|text|space)$/,Ot=Array.isArray,Ft=gt.slice,W=Object.assign;function O(t){t&&t.parentNode&&t.remove()}function c(t,e,n){var o,i,r,a={},l=arguments.length;for(r in e)r=="key"?o=e[r]:r=="ref"&&typeof t!="function"?i=e[r]:a[r]=e[r];return l>2&&(a.children=l>3?Ft.call(arguments,2):n),nt(t,a,o,i,null)}function nt(t,e,n,o,i){var r={type:t,props:e,key:n,ref:o,__k:null,__:null,__b:0,__e:null,__c:null,constructor:ot,__v:i||++Ut,__i:-1,__u:0};return!i&&w.vnode&&w.vnode(r),r}function j(t){return t.children}function G(t,e){this.props=t,this.context=e,this.__g=0}function Q(t,e){if(e!=null){for(var n;e<t.__k.length;e++)if((n=t.__k[e])&&n.__e)return n.__e;if(typeof t.type!="function"||t.props.__P)return null}return t.__&&Q(t.__,t.__i+1)}function Lt(t){(8&t.__g||(t.__g|=8,z.push(t),vt++))&&Mt==w.debounceRendering||((Mt=w.debounceRendering)||queueMicrotask)(Wt)}function Wt(){try{for(var t,e,n,o,i,r,a,l=1;z.length;)if(w.__k&&w.__k(),z.length>l&&z.sort(qt),t=z.shift(),l=z.length,t&&8&t.__g&&(i=t.__P)&&(o=(e=t.__v).__e,r=[],a=[],(n=W({constructor:ot},e)).__v=e.__v+1,w.vnode&&w.vnode(n),Dt(i,n,e,t.__n,i.namespaceURI,32&e.__u?[o]:null,r,o||Q(e),32&e.__u,a),n.__v=e.__v,n.__.__k[n.__i]=n,Gt(r,n,a),e.__=e.__e=null,n.__e!=o))for(;(n=n.__)&&n.__c&&!n.props.__P;)n.__e=null,n.__k.some(function(d){return d&&(n.__e=d.__e)})}finally{(vt=z.length)&&(Mt||queueMicrotask)(Wt)}}function Qt(t,e,n,o,i,r,a,l,d,b,u){var _,v,s,p,x,g,h,m=o.__k||gt;for(Ot(e)||(e=[e]),d=Ne(n,e,m,d,g=e.length),_=0;_<g;_++)(s=n.__k[_])!=null&&(v=~s.__i&&m[s.__i]||bt,s.__i=_,h=Dt(t,s,v,i,r,a,l,d,b,u),p=s.__e,(v.ref!=s.ref||8&v.__u)&&(v.ref&&Et(v.ref,null,s,v),s.ref&&u.push(s.ref,s.__c||p,s)),x=x||p,!(4&s.__u)||s.__v&&d&&d==v.__e&&typeof s.type=="function"?typeof s.type=="function"&&h!==void 0?d=h:p&&(d=p.nextSibling):d=Yt(s,d,t,!v.__v),v.__&&(v.__=v.__e=null),s.__u&=-21);return n.__e=x,d}function Ne(t,e,n,o,i){var r,a,l,d,b,u,_,v,s,p=n.length,x=p,g=0,h=0,m=t.__k=Array(i);for(r=0;r<i;r++)(a=e[r])!=null&&typeof a!="boolean"&&typeof a!="function"?(typeof a!="object"||a.constructor===String?a=m[r]=nt(null,a):Ot(a)?a=m[r]=nt(j,{children:a}):a.constructor===ot&&a.__b?a=m[r]=nt(a.type,a.props,a.key,a.ref,a.__v):m[r]=a,d=r+g,a.__=t,a.__b=t.__b+1,l=null,~(b=a.__i=Ie(a,n,d,x))&&(x--,(l=n[b])&&(l.__u|=2)),l&&l.__v?(a.__u|=16,b==d-1?g--:b==d+1?g++:b!=d&&(b>d?g--:g++,h=1)):(~b||(i>p?g--:i<p&&g++),typeof a.type!="function"&&(a.__u|=4))):m[r]=null;if(h){for(u=[],_=[],r=0;r<i;r++)if((a=m[r])&&16&a.__u){for(g=0,v=u.length;g<v;)u[s=g+v>>1]<a.__i?g=s+1:v=s;u[g]=a.__i,_[r]=g+1}for(g=u.length;r--;)_[r]&&(_[r]==g?g--:m[r].__u|=4)}if(x)for(r=0;r<p;r++)!(l=n[r])||2&l.__u||(l.__e==o&&(o=Q(l)),Nt(l,l));return o}function Yt(t,e,n,o){var i,r,a,l,d;if(typeof t.type=="function"){if(t.props.__P)return e;if(i=t.__k)for(r=0;r<i.length;r++)(a=i[r])&&(a.__=t,e=Yt(a,e,n,!1));return e}for(e&&!e.parentNode&&(e=Q(t))&&!e.parentNode&&(e=null),l=t.__e,d=e;d&&d.nodeType==8;)d=d.nextSibling;for(l!=d&&(!o&&n.moveBefore&&l.parentNode?n.moveBefore(l,e):n.insertBefore(l,e||null)),e=l;(e=e&&e.nextSibling)&&e.nodeType==8&&!e.data.startsWith("$s"););return e}function Ie(t,e,n,o){var i,r=t.key,a=t.type,l=e[n],d=l&&!(2&l.__u);if(l===null&&r==null||d&&r==l.key&&a==l.type)return n;if(o>(d?1:0)){for(i=n-1;i>=0;i--)if((l=e[i])&&!(2&l.__u)&&r==l.key&&a==l.type)return i;for(i=n+1;i<e.length;i++)if((l=e[i])&&!(2&l.__u)&&r==l.key&&a==l.type)return i}return-1}function zt(t,e,n){n==null&&(n=""),e[0]=="-"?t.setProperty(e,n):t[e]=n}function ft(t,e,n,o,i){var r,a;if(e=="style")if(typeof n=="string")t.style.cssText=n;else{if(typeof o=="string"&&(t.style.cssText=o=""),o)for(e in o)n&&e in n||zt(t.style,e);if(n)for(e in n)o&&n[e]===o[e]||zt(t.style,e,n[e])}else if(e[0]=="o"&&e[1]=="n")typeof n!="function"&&(n=null),(t.__e||(t.__e={}))[e]=n,n&&typeof o=="function"||(a=Tt[e]||(Tt[e]=Re(e)),(t.__a||(t.__a={}))[e]=Bt,r=e!=(e=e.replace(Vt,"$1")),(e=e.slice(2))[0]<"a"&&(e=e.toLowerCase()),n?t.addEventListener(e,a,r):t.removeEventListener(e,a,r));else{if(i=="http://www.w3.org/2000/svg")e=e.replace(/xlink(H|:h)/,"h").replace(/sName$/,"s");else if(e!="width"&&e!="height"&&e!="href"&&e!="list"&&e!="form"&&e!="tabIndex"&&e!="download"&&e!="rowSpan"&&e!="colSpan"&&e!="role"&&e!="popover"&&e in t)try{return void(t[e]=n??"")}catch{}if(typeof n=="function")return;n==null||n===!1&&e[4]!="-"?t.removeAttribute(e):t.setAttribute(e,e=="popover"&&n==1?"":n)}}function Re(t){return function(e){var n=this.__e;if(n){if(n=n[t],e[pt]==null)e[pt]=Bt++;else if(e[pt]<this.__a[t])return;return n(w.event?w.event(e):e)}}}function Dt(t,e,n,o,i,r,a,l,d,b){var u,_,v,s,p,x,g,h,m,C,k,R,S,$,F,q,E,N,D=e.type;if(e.constructor!==ot)return null;128&n.__u&&(d=32&n.__u,u=n.__c.__z)&&(e.__u|=d,_=r=[],u.nodeType==8?l=_t(u,r):r.push(u),l=r[0]||l),(u=w.__b)&&u(e);t:if(typeof D=="function"){v=a.length;try{if(h=e.props,m=(u=D.prototype)&&u.render,C=(u=D.contextType)&&o[u.__c],k=u?C?C.props.value:u.__:o,(s=n.__c)?(e.__c=s,2&s.__g&&(s.__g|=1)):(m?e.__c=s=new D(h,k):(e.__c=s=new G(h,k),s.constructor=D,s.render=He),C&&C.sub(s),s.state||(s.state={}),s.__n=o,s.__g|=8,s.__h=[],s.__k=[]),m&&(s.__s||(s.__s=s.state),D.getDerivedStateFromProps&&(s.__s==s.state&&(s.__s=W({},s.__s)),W(s.__s,D.getDerivedStateFromProps(h,s.__s)))),p=s.props,x=s.state,s.__v=e,n.__c){if(h!==p&&m&&!D.getDerivedStateFromProps&&s.componentWillReceiveProps&&s.componentWillReceiveProps(h,k),e.__v==n.__v&&!(8&s.__g)||!(4&s.__g)&&s.shouldComponentUpdate&&s.shouldComponentUpdate(h,s.__s,k)===!1){e.__v!=n.__v&&(s.props=h,s.state=s.__s,s.__g&=-9),e.__e=n.__e,e.__k=n.__k,e.__k.some(function(f){f&&(f.__=e)}),gt.push.apply(s.__h,s.__k),s.__k=[],s.__h.length&&a.push(s),l=Q(n);break t}s.componentWillUpdate&&s.componentWillUpdate(h,s.__s,k),m&&s.componentDidUpdate&&s.__h.push(function(){s.componentDidUpdate(p,x,g)})}else m&&!D.getDerivedStateFromProps&&s.componentWillMount&&s.componentWillMount(),m&&s.componentDidMount&&s.__h.push(s.componentDidMount);s.context=k,s.props=h,s.__P=t,s.__g&=-5,R=w.__r,S=m?1:25;do s.__g&=-9,R&&R(e),u=s.render(s.props,s.state=s.__s,s.context);while(8&s.__g&&--S);m&&(gt.push.apply(s.__h,s.__k),s.__k=[]),s.state=s.__s,s.getChildContext&&(o=W({},o,s.getChildContext())),m&&n.__c&&s.getSnapshotBeforeUpdate&&(g=s.getSnapshotBeforeUpdate(p,x)),$=u&&u.type===j&&u.key==null?u.props.children:u,h.__P&&(u=l,i=(t=h.__P).namespaceURI,d=r=null,n.props&&n.props.__P!=t&&(n.__k.some(function(f){f&&Nt(f,f)}),n.__k=null),l=n.__k&&Q(n,0)),l=Qt(t,$,e,n,o,i,r,a,l,d,b),h.__P&&(e.__e=null,l=u),e.__u&=-161,_&&_.some(O),s.__h.length&&a.push(s),1&s.__g&&(s.__g&=-4)}catch(f){if(a.length=v,e.__v=null,d||r)if(f&&f.then){if(e.__u|=128|d,r){for(~(E=r.indexOf(l||void 0))||(E=r.length);(N=r[E-1])&&N.nodeType==8;)E--;for(;E<r.length;E++)if(N=r[E])if(r[E]=null,F){if(N==q)break}else{if(N.nodeType!=8)break;N.data.startsWith("$s")&&(q=_t(F=N))}}if(!F){for(;l&&l.nodeType==8&&l.nextSibling;)l=l.nextSibling;F=l}(u=_t(F=e.__c.__z||(e.__c.__z=F)))?(e.__e=F,l=u):e.__e=l,l=l&&l.nextSibling}else r&&r.some(O);else e.__e=n.__e;e.__k||(e.__k=n.__k||[]),e.__k.some(function(y){y&&(y.__=e)}),f&&f.then||Xt(e),(u=n.__c)&&u.__v!=e&&((e.__c=u).__v=e),w.__e(f,e,n)}}else l=e.__e=je(n.__e,e,n,o,i,r,a,d,b,t);return(u=w.diffed)&&u(e),l}function _t(t,e){if(t&&t.nodeType==8&&t.data.startsWith("$s"))for(var n=1;t=t.nextSibling;){if(t.nodeType==8){if(t.data.startsWith("$s"))n++;else if(t.data.startsWith("/$s")&&!--n)return t}e&&e.push(t)}}function Xt(t){t&&(t.__c&&(t.__c.__g|=4),t.__k&&t.__k.some(Xt))}function Gt(t,e,n){for(var o=0;o<n.length;)Et(n[o++],n[o++],n[o++]);w.__c&&w.__c(e,t),t.some(function(i){try{t=i.__h,i.__h=[],t.some(function(r){r.call(i)})}catch(r){w.__e(r,i.__v)}})}function je(t,e,n,o,i,r,a,l,d,b){var u,_,v,s,p,x,g,h,m=n.props||bt,C=e.props,k=e.type;if(k=="svg"?i="http://www.w3.org/2000/svg":k=="math"?i="http://www.w3.org/1998/Math/MathML":i||(i="http://www.w3.org/1999/xhtml"),r){for(u=0;u<r.length;u++)if((p=r[u])&&(k?p.localName==k:p.nodeType==3)){t=p,r[u]=null;break}}if(!t){if(h=b.ownerDocument||document,!k)return h.createTextNode(C);t=h.createElementNS(i,k,C.is?C:b),l&&(w.__m&&w.__m(e,r),l=!1),r=null}if(k){if(b=k=="template"&&t.content||t,r=k=="textarea"&&C.defaultValue!=null?null:r&&Ft.call(b.childNodes),!l&&r)for(m={},u=0;u<t.attributes.length;u++)m[(p=t.attributes[u]).name]=p.value;for(u in m)p=m[u],u=="dangerouslySetInnerHTML"?v=p:u=="children"||u in C||u=="value"&&"defaultValue"in C||u=="checked"&&"defaultChecked"in C||ft(t,u,null,p,i);for(u in C)p=C[u],u=="children"?s=p:u=="dangerouslySetInnerHTML"?_=p:u=="value"?x=p:u=="checked"?g=p:l&&typeof p!="function"||m[u]===p||ft(t,u,p,m[u],i);_?(l||v&&(_.__html==v.__html||_.__html==t.innerHTML)||(t.innerHTML=_.__html),e.__k=[]):(v&&(t.textContent=""),(k=="foreignObject"||i=="http://www.w3.org/1998/Math/MathML"&&Ee.test(k))&&(i="http://www.w3.org/1999/xhtml"),Qt(b,s,e,n,o,i,r,a,r?r[0]:n.__k&&Q(n,0),l,d),r&&r.some(O)),l&&k!="textarea"||(u="value",k=="progress"&&x==null?t.removeAttribute(u):x==null||x===t[u]&&(k!="progress"||x)||ft(t,u,x,m[u],i),u="checked",g!=null&&g!=t[u]&&ft(t,u,g,m[u],i))}else m===C||l&&t.data==C||(t.data=C);return t}function Et(t,e,n,o){try{typeof t=="function"?e?e.__x=t(e)||1:o&&(o=o.__c||o.__e)&&(e=o.__x)&&(o.__x=null,typeof e=="function"?e():t(null)):t.current=e}catch(i){w.__e(i,n)}}function Nt(t,e,n){var o,i,r,a;if(w.unmount&&w.unmount(t),!(o=t.ref)||o.current&&o.current!=t.__e||Et(o,null,e,t),o=t.__c){if(o.componentWillUnmount)try{o.componentWillUnmount()}catch(l){w.__e(l,e)}o.__P=o.__n=null}if(o=t.__k)for(a=0;a<o.length;a++)o[a]&&Nt(o[a],e,typeof t.type!="function"||n&&!t.props.__P);n||((o=t.__c)&&(o=o.__z)&&(i=_t(o,r=[]))&&(o==t.__e&&r.some(O),O(i),O(o)),O(t.__e)),t.__e=t.__c=t.__=null}function He(t,e,n){return this.constructor(t,n)}function It(t,e){var n,o,i,r;w.__&&w.__(t,e),e.nodeType==9&&(e=e.documentElement),o=(n=t&&32&t.__u)?null:e.__k,e.__k=nt(j,{children:[t]}),i=[],r=[],Dt(e,e.__k,o||bt,bt,e.namespaceURI,o?null:e.firstChild?Ft.call(e.childNodes):null,i,o?o.__e:e.firstChild,n,r),Gt(i,e.__k,r),e.__k.props.children=null}w={__e:function(t,e,n,o){for(var i,r,a;e=e.__;)if((i=e.__c)&&(e=i.__v)&&!(1&i.__g)){i.__g|=4;try{if((a=(r=i.constructor)&&r.getDerivedStateFromError)&&i.setState(r.getDerivedStateFromError(t)),i.componentDidCatch&&(i.componentDidCatch(t,o||{}),a=1),a&&8&i.__g)return void(i.__g|=2)}catch(l){t=l}}throw vt=0,t}},Ut=0,$t=function(t){return t!=null&&t.constructor===ot},G.prototype.setState=function(t,e){var n=this.__s;n&&n!=this.state||(n=this.__s=W({},this.state)),typeof t=="function"&&(t=t(W({},n),this.props)),t&&(W(n,t),this.__v&&(e&&this.__k.push(e),Lt(this)))},G.prototype.forceUpdate=function(t){this.__v&&(this.__g|=4,t&&this.__h.push(t),Lt(this))},G.prototype.render=j,z=[],vt=0,qt=function(t,e){return t.__v.__b-e.__v.__b},pt=Symbol(),Vt=/(PointerCapture)$|Capture$/i,Bt=0,Tt={},De=0;var ie,K,Kt,Ae=Object.is,Rt=0,re=[],ht=[],B=w,Zt=B.__r,Jt=B.diffed,te=B.__c,ee=B.unmount;function Le(t){var e=ie++;B.__h&&B.__h(K,e,Rt||t),Rt=0;var n=K.__H||(K.__H={__:[],__h:[]});return n.__[e]||(n.__[e]={})}function Z(t){return Rt=5,mt(function(){return{current:t}},[])}function mt(t,e){var n=Le(7);return qe(n.__H,e)&&(n.__=t(),n.__H=e),n.__}function ae(t){for(var e,n=[],o=function(){try{it(e)}catch(i){t?B.__e(i,{__:(e=e.__P)&&e.__v}):(e.__c=function(){throw i},n.push(e))}};e=ht.shift();)o();ht=n}function ze(){var t;do for(ae(1);t=re.shift();){var e=t.__H;if(t.__P&&e)try{e.__h.some(it),e.__h.some(jt),e.__h=[]}catch(n){e.__h=[],B.__e(n,t.__v)}}while(ht.length)}B.__k=ae,B.__r=function(t){Zt&&Zt(t);var e=t.__c,n=e.__H;n&&(K==e?e.__h=[]:(n.__h.some(it),n.__h.some(jt)),n.__h=[],n.__.some(function(o){o.__N&&(o.__=o.__N),o.u=o.__N=void 0})),K=e,ie=0},B.diffed=function(t){Jt&&Jt(t);var e=t.__c;e&&e.__H&&(e.__H.__h.length&&oe(re.push(e)),e.__H.__.some(function(n){n.u&&(n.__H=n.u)})),K=null},B.__c=function(t,e){e.some(function(n){try{n.__h.some(it),n.__h=n.__h.filter(function(o){return!o.__||jt(o)})}catch(o){n.__h=[function(){throw o}]}}),te&&te(t,e)},B.unmount=function(t){ee&&ee(t);var e,n,o=t.__c;o&&o.__H&&(o.__H.__.some(function(i){try{if(i.__P&&i.__c){if(n===void 0){for(n=t.__;n&&(!n.__c||!n.__c.__P);)n=n.__;n=n&&n.__c}i.__P=n,oe(ht.push(i))}else it(i)}catch(r){e=r}}),o.__H=void 0,e&&B.__e(e,o.__v))};var ne=typeof requestAnimationFrame=="function";function Ue(t){var e=function(){clearTimeout(n),ne&&cancelAnimationFrame(o),setTimeout(t)},n=setTimeout(e,35),o=ne&&requestAnimationFrame(e)}function oe(t){t!=1&&Kt==B.requestAnimationFrame||((Kt=B.requestAnimationFrame)||Ue)(ze)}function it(t){var e=t.__c;typeof e=="function"&&(t.__c=void 0,e())}function jt(t){t.__c=t.__()}function qe(t,e){return!t||t.length!=e.length||e.some(function(n,o){return!Ae(n,t[o])})}var Ve=Symbol.for("preact-signals");function kt(){if(A>1)A--;else{var t,e=!1;for((function(){var i=xt;for(xt=void 0;i!==void 0;){var r=i.S;if(r.v===i.v)for(var a=r.t;a!==void 0;a=a.x)a.i===i.i&&(a.i=r.i);i=i.o}})();at!==void 0;){var n=at;for(at=void 0,yt++;n!==void 0;){var o=n.u;if(n.u=void 0,n.f&=-3,!(8&n.f)&&le(n))try{n.c()}catch(i){e||(t=i,e=!0)}n=o}}if(yt=0,A--,e)throw t}}function J(t){if(A>0)return t();Ht=++Oe,A++;try{return t()}finally{kt()}}var rt,P=void 0;function st(t){var e=P,n=rt;P=void 0,rt=void 0;try{return t()}finally{P=e,rt=n}}var at=void 0,A=0,yt=0,Oe=0,Ht=0,xt=void 0,wt=0;function se(t){if(P!==void 0){var e=t.n;if(e===void 0||e.t!==P)return e={i:0,S:t,p:P.s,n:void 0,t:P,e:void 0,x:void 0,r:e},P.s!==void 0&&(P.s.n=e),P.s=e,t.n=e,32&P.f&&t.S(e),e;if(e.i===-1)return e.i=0,e.n!==void 0&&(e.n.p=e.p,e.p!==void 0&&(e.p.n=e.n),e.p=P.s,e.n=void 0,P.s.n=e,P.s=e),e}}function T(t,e){this.v=t,this.i=0,this.n=void 0,this.t=void 0,this.l=0,this.W=e?.watched,this.Z=e?.unwatched,this.name=e?.name}T.prototype.brand=Ve;T.prototype.h=function(){return!0};T.prototype.S=function(t){var e=this,n=this.t;n!==t&&t.e===void 0&&(t.x=n,this.t=t,n!==void 0?n.e=t:st(function(){var o;(o=e.W)==null||o.call(e)}))};T.prototype.U=function(t){var e=this;if(this.t!==void 0){var n=t.e,o=t.x;n!==void 0&&(n.x=o,t.e=void 0),o!==void 0&&(o.e=n,t.x=void 0),t===this.t&&(this.t=o,o===void 0&&st(function(){var i;(i=e.Z)==null||i.call(e)}))}};T.prototype.subscribe=function(t){var e=this;return H(function(){var n=e.value;st(function(){return t(n)})},{name:"sub"})};T.prototype.valueOf=function(){return this.value};T.prototype.toString=function(){return this.value+""};T.prototype.toJSON=function(){return this.value};T.prototype.peek=function(){var t=this;return st(function(){return t.value})};Object.defineProperty(T.prototype,"value",{get:function(){var t=se(this);return t!==void 0&&(t.i=this.i),this.v},set:function(t){if(t!==this.v){if(yt>100)throw new Error("Cycle detected");(function(n){A!==0&&yt===0&&n.l!==Ht&&(n.l=Ht,xt={S:n,v:n.v,i:n.i,o:xt})})(this),this.v=t,this.i++,wt++,A++;try{for(var e=this.t;e!==void 0;e=e.x)e.t.N()}finally{kt()}}}});function I(t,e){return new T(t,e)}function le(t){for(var e=t.s;e!==void 0;e=e.n)if(e.S.i!==e.i||!e.S.h()||e.S.i!==e.i)return!0;return!1}function ce(t){for(var e=t.s;e!==void 0;e=e.n){var n=e.S.n;if(n!==void 0&&(e.r=n),e.S.n=e,e.i=-1,e.n===void 0){t.s=e;break}}}function ue(t){for(var e=t.s,n=void 0;e!==void 0;){var o=e.p;e.i===-1?(e.S.U(e),o!==void 0&&(o.n=e.n),e.n!==void 0&&(e.n.p=o)):n=e,e.S.n=e.r,e.r!==void 0&&(e.r=void 0),e=o}t.s=n}function Y(t,e){T.call(this,void 0,e),this.x=t,this.s=void 0,this.g=wt-1,this.f=4}Y.prototype=new T;Y.prototype.h=function(){if(this.f&=-3,1&this.f)return!1;if((36&this.f)==32||(this.f&=-5,this.g===wt))return!0;if(this.g=wt,this.f|=1,this.i>0&&!le(this))return this.f&=-2,!0;var t=P;try{ce(this),P=this;var e=this.x();(16&this.f||this.v!==e||this.i===0)&&(this.v=e,this.f&=-17,this.i++)}catch(n){this.v=n,this.f|=16,this.i++}return P=t,ue(this),this.f&=-2,!0};Y.prototype.S=function(t){if(this.t===void 0){this.f|=36;for(var e=this.s;e!==void 0;e=e.n)e.S.S(e)}T.prototype.S.call(this,t)};Y.prototype.U=function(t){if(this.t!==void 0&&(T.prototype.U.call(this,t),this.t===void 0)){this.f&=-33;for(var e=this.s;e!==void 0;e=e.n)e.S.U(e)}};Y.prototype.N=function(){if(!(2&this.f)){this.f|=6;for(var t=this.t;t!==void 0;t=t.x)t.t.N()}};Object.defineProperty(Y.prototype,"value",{get:function(){if(1&this.f)throw new Error("Cycle detected");var t=se(this);if(this.h(),t!==void 0&&(t.i=this.i),16&this.f)throw this.v;return this.v}});function U(t,e){return new Y(t,e)}function de(t){var e=t.j;if(t.j=void 0,typeof e=="function"){A++;var n=P;P=void 0;try{e()}catch(o){throw t.f&=-2,t.f|=8,At(t),o}finally{P=n,kt()}}}function At(t){for(var e=t.s;e!==void 0;e=e.n)e.S.U(e);t.x=void 0,t.s=void 0,de(t)}function We(t){if(P!==this)throw new Error("Out-of-order effect");ue(this),P=t,this.f&=-2;try{8&this.f&&At(this)}finally{kt()}}function tt(t,e){this.x=t,this.j=void 0,this.s=void 0,this.u=void 0,this.f=32,this.name=e?.name,rt&&rt.push(this)}tt.prototype.c=function(){var t=this.S();try{if(8&this.f||this.x===void 0)return;var e=this.x();typeof e=="function"&&(this.j=e)}finally{t()}};tt.prototype.S=function(){if(1&this.f)throw new Error("Cycle detected");this.f|=1,this.f&=-9,de(this),ce(this),A++;var t=P;return P=this,We.bind(this,t)};tt.prototype.N=function(){2&this.f||(this.f|=2,this.u=at,at=this)};tt.prototype.d=function(){this.f|=8,1&this.f||At(this)};tt.prototype.dispose=function(){this.d()};function H(t,e){var n=new tt(t,e);try{n.c()}catch(i){throw n.d(),i}var o=n.d.bind(n);return o[Symbol.dispose]=o,o}var fe,Ct,St,Qe=typeof window<"u"&&!!window.__PREACT_SIGNALS_DEVTOOLS__;var pe=[];H(function(){fe=this.N})();function et(t,e){w[t]=e.bind(null,w[t]||function(){})}function lt(t){if(St){var e=St;St=void 0,e()}St=t&&t.S()}function _e(t){var e=this,n=t.data,o=Xe(n);o.name="ReactiveDom",o.value=n;var i=mt(function(){for(var l=e,d=e.__v;d=d.__;)if(d.__c){d.__c.__$f|=4;break}var b=U(function(){var s=o.value.value;return s===0?0:s===!0?"":s||""}),u=U(function(){return!Array.isArray(b.value)&&!$t(b.value)}),_=H(function(){if(this.N=ve,u.value){var s=b.value;l.__v&&l.__v.__e&&l.__v.__e.nodeType===3&&(l.__v.__e.data=s)}}),v=e.__$u.d;return e.__$u.d=function(){_(),v.call(this)},[u,b]},[]),r=i[0],a=i[1];return r.value?a.peek():a.value}_e.displayName="ReactiveTextNode";Object.defineProperties(T.prototype,{constructor:{configurable:!0,value:c(j,null).constructor},type:{configurable:!0,value:_e},props:{configurable:!0,get:function(){var t=this;return{data:{get value(){return t.value}}}}},__b:{configurable:!0,value:1}});et("__b",function(t,e){if(lt(),Ct=void 0,typeof e.type=="string"){var n,o=e.props;for(var i in o)if(i!=="children"){var r=o[i];r instanceof T&&(n||(e.__np=n={}),n[i]=r,o[i]=r.peek())}}t(e)});et("__r",function(t,e){if(t(e),e.type!==j){lt();var n,o=e.__c;o&&(o.__$f&=-2,(n=o.__$u)===void 0&&(o.__$u=n=(function(i,r){var a;return H(function(){a=this},{name:r}),a.c=i,a})((function(i){return function(){var r;Qe&&((r=this.y)==null||r.call(this)),i.__$f|=1,i.setState({})}})(o),typeof e.type=="function"?e.type.displayName||e.type.name:""))),Ct=o,lt(n)}});et("__e",function(t,e,n,o){lt(),Ct=void 0,t(e,n,o)});et("diffed",function(t,e){lt(),Ct=void 0;var n;if(typeof e.type=="string"&&(n=e.__e)){var o=e.__np,i=e.props,r=n.U;if(r)for(var a in r){var l=r[a];l===void 0||o&&a in o||(l.d(),r[a]=void 0)}if(o){r||(r={},n.U=r);for(var d in o){var b=r[d],u=o[d];b===void 0?(b=Ye(n,d,u,i),r[d]=b):b.o(u,i)}}}t(e)});function Ye(t,e,n,o){var i=e in t&&t.ownerSVGElement===void 0,r=I(n);return{o:function(a,l){r.value=a,o=l},d:H(function(){this.N=ve;var a=r.value.value;o[e]!==a&&(o[e]=a,i?t[e]=a:a!=null&&(a!==!1||e[4]==="-")?t.setAttribute(e,a):t.removeAttribute(e))})}}et("unmount",function(t,e){if(typeof e.type=="string"){var n=e.__e;if(n){var o=n.U;if(o){n.U=void 0;for(var i in o){var r=o[i];r&&r.d()}}}var a=e.__np;if(a){var l=e.props;for(var d in a)l[d]=a[d]}e.__np=void 0}else{var b=e.__c;if(b){b.__$f|=8;var u=b.__$u;u&&(b.__$u=void 0,u.d())}}t(e)});et("__h",function(t,e,n,o){o<3&&(e.__$f|=2),t(e,n,o)});G.prototype.shouldComponentUpdate=function(t,e){if(this.__R)return!0;var n=this.__$u,o=n&&n.s!==void 0;for(var i in e)return!0;if(this.__f||typeof this.u=="boolean"&&this.u===!0){var r=2&this.__$f;if(!(o||r||4&this.__$f)||1&this.__$f)return!0}else if(!(o||4&this.__$f)||3&this.__$f)return!0;for(var a in t)if(a!=="__source"&&t[a]!==this.props[a])return!0;for(var l in this.props)if(!(l in t))return!0;return!1};function Xe(t,e){return mt(function(){return I(t,e)},[])}var Ge=function(t){queueMicrotask(function(){queueMicrotask(t)})};function Ke(){J(function(){for(var t;t=pe.shift();)fe.call(t)})}function ve(){pe.push(this)===1&&(w.requestAnimationFrame||Ge)(Ke)}function be(t={}){let e=I([]),n=I({autoSave:!1,autoMuxFmp4:!0,showFloatingPanel:!0,maxMemoryMB:512,panelPosition:null,...t}),o=I(!1),i=I(!1),r=I(!1),a=I(""),l=I({}),d=null,b=U(()=>e.value.filter(S=>!S.drmProtected)),u=U(()=>b.value[0]||null),_=U(()=>!!n.value.showFloatingPanel&&!i.value&&!r.value&&b.value.length>0);function v(S){if(!Array.isArray(S))return;let $=e.value.length;J(()=>{i.value&&S.length>$&&(i.value=!1),e.value=S})}function s(S){S&&(n.value={...n.value,...S})}function p(S,$){l.value={...l.value,[S]:$}}function x(S){let $=l.value[S.id];return typeof $=="string"?$:S.title||"\u672A\u547D\u540D\u89C6\u9891"}function g(){l.value={}}function h(S,$=2600){a.value=S,d&&clearTimeout(d),d=setTimeout(()=>{a.value="",d=null},$),d&&typeof d.unref=="function"&&d.unref()}function m(){o.value=!o.value}function C(){o.value=!1}function k(){J(()=>{i.value=!0,o.value=!1})}function R(S){r.value=!!S}return{sessions:e,settings:n,expanded:o,dismissed:i,isFullscreen:r,toast:a,draftNames:l,capturableSessions:b,primarySession:u,shouldShowFloating:_,setSessions:v,setSettings:s,setDraftName:p,getEffectiveName:x,clearDrafts:g,showToast:h,toggleExpanded:m,collapse:C,dismiss:k,setFullscreen:R}}function ct(t){if(!t||t<=0)return"0 B";let e=["B","KB","MB","GB"],n=0,o=t;for(;o>=1024&&n<e.length-1;)o/=1024,n++;return`${o.toFixed(o>=100||n===0?0:1)} ${e[n]}`}function ge(t){if(!t||!Number.isFinite(t)||t<=0)return"--:--";let e=Math.floor(t),n=Math.floor(e/3600),o=Math.floor(e%3600/60),i=e%60,r=String(o).padStart(2,"0"),a=String(i).padStart(2,"0");return n>0?`${n}:${r}:${a}`:`${r}:${a}`}function he(t){if(!t||t.type==="direct")return".mp4";let n=(t.tracks||[]).filter(r=>r.totalBytes>0);return n.length===0||n.every(r=>r.isFmp4)?".mp4":n.some(r=>(r.mimeType||"").toLowerCase().includes("webm"))?".webm":".mp4"}function me(t){let n=(t&&t.tracks||[]).filter(i=>i.totalBytes>0);if(n.length===0)return t?.type==="direct"?"\u76F4\u94FE MP4":"MSE \u6D41";let o=[...new Set(n.map(i=>i.kind).filter(i=>i!=="unknown"))];return o.includes("video")&&o.includes("audio")?"\u97F3\u89C6\u9891\u53CC\u8F68":o.includes("video")?"\u89C6\u9891\u8F68":o.includes("audio")?"\u97F3\u9891\u8F68":"MSE \u6D41"}function ye({size:t=12}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M4.5 3.2L12.8 8L4.5 12.8V3.2Z",fill:"currentColor"}))}function ut({size:t=14}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M8 2.5V10.5M8 10.5L4.8 7.3M8 10.5L11.2 7.3M2.8 12.8H13.2",stroke:"currentColor","stroke-width":"1.75","stroke-linecap":"round","stroke-linejoin":"round"}))}function Pt({size:t=14}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("circle",{cx:"8",cy:"8",r:"5.6",stroke:"currentColor","stroke-width":"1.6"}),c("path",{d:"M8 4.8V8.2L10.3 9.6",stroke:"currentColor","stroke-width":"1.6","stroke-linecap":"round","stroke-linejoin":"round"}))}function X({size:t=14}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M3.2 8.4L6.5 11.6L12.8 4.6",stroke:"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round"}))}function dt({size:t=13}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M4.2 4.2L11.8 11.8M11.8 4.2L4.2 11.8",stroke:"currentColor","stroke-width":"1.75","stroke-linecap":"round"}))}function xe({size:t=14}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M4 6.2L8 10.2L12 6.2",stroke:"currentColor","stroke-width":"1.75","stroke-linecap":"round","stroke-linejoin":"round"}))}function we({size:t=13}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M3 4.5H13M5.8 4.5V3.2C5.8 2.8 6.1 2.5 6.5 2.5H9.5C9.9 2.5 10.2 2.8 10.2 3.2V4.5M11.8 4.5L11.2 12.6C11.1 13.1 10.7 13.5 10.2 13.5H5.8C5.3 13.5 4.9 13.1 4.8 12.6L4.2 4.5",stroke:"currentColor","stroke-width":"1.5","stroke-linecap":"round","stroke-linejoin":"round"}))}function ke({size:t=12}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true"},c("path",{d:"M8 2L13 4V8.2C13 11.2 10.9 13.4 8 14.2C5.1 13.4 3 11.2 3 8.2V4L8 2Z",stroke:"currentColor","stroke-width":"1.6","stroke-linejoin":"round"}))}function Se({percent:t=0,ready:e=!1,saved:n=!1,queued:o=!1,size:i=26}){let a=(i-2.5)/2,l=2*Math.PI*a,d=Math.min(100,Math.max(0,t)),b=l*(1-d/100),u=n||e;return c("div",{class:`vb-ring ${u?"is-done":o?"is-queued":""}`,style:{width:`${i}px`,height:`${i}px`}},c("svg",{width:i,height:i,viewBox:`0 0 ${i} ${i}`},c("circle",{class:"vb-ring-track",cx:i/2,cy:i/2,r:a,"stroke-width":2.5,fill:"none"}),c("circle",{class:"vb-ring-fill",cx:i/2,cy:i/2,r:a,"stroke-width":2.5,fill:"none","stroke-dasharray":l,"stroke-dashoffset":b,"stroke-linecap":"round"})),c("span",{class:"vb-ring-center"},u?c(X,{size:12}):c("span",{class:"vb-ring-pct"},d)))}function Ce({session:t,filenameValue:e,onFilenameChange:n,onSave:o,onFastDownload:i,onCancelDownload:r,onQueueSave:a,onCancelQueue:l,editable:d=!0}){let b=Z(null),u=t.bufferedRatio||0,_=Math.min(100,Math.round(u*100)),v=!!t.downloading,s=Math.min(100,Math.round((t.downloadRatio||0)*100)),p=!!(t.type==="direct"||t.ended||u>=.985||t.memoryCapped),x=!!(t.canFastDownload&&!t.memoryCapped),g=!!(t.queuedForSave&&!p&&!v),h=!!t.savedComplete,m=he(t),C=me(t),k=t.knownTotalBytes||t.totalBytes||0,R=t.downloadSpeedBps>0?` \xB7 ${ct(t.downloadSpeedBps)}/s`:"",S=()=>((b.current?b.current.value:e)||t.title||"").trim(),$=f=>{f&&f.stopPropagation(),o(t.id,{customFilename:S(),partial:!!(t.memoryCapped&&!t.ended&&u<.985)})},F=f=>{f&&f.stopPropagation(),v?r&&r(t.id):x&&i&&i(t.id,{customFilename:S()})},q=f=>{f&&f.stopPropagation(),g?l&&l(t.id):a&&a(t.id,{customFilename:S()})},E=f=>{f.stopPropagation(),f.key==="Enter"&&!t.drmProtected?p?$():x?F():q():f.key==="Escape"&&f.target.blur()},N=v?s:t.type==="direct"?100:_,D=v?`\u52A0\u901F\u4E0B\u8F7D ${s}%${R}`:t.memoryCapped?"\u5DF2\u8FBE\u5185\u5B58\u4E0A\u9650 \xB7 \u53EF\u4FDD\u5B58\u5F53\u524D\u7247\u6BB5":t.type==="direct"?"\u76F4\u94FE\u5C31\u7EEA":p?"\u5DF2\u5B8C\u6574\u7F13\u5B58":g?`\u7F13\u51B2 ${_}% \xB7 \u5B8C\u540E\u81EA\u52A8\u5B58`:`\u7F13\u51B2 ${_}%`;return c("div",{class:`vb-card ${t.drmProtected?"is-drm":""}`},d&&!t.drmProtected?c("div",{class:"vb-input-wrap"},c("input",{ref:b,class:"vb-name-input",type:"text","data-role":"filename-input","data-session-id":t.id,value:e,placeholder:"\u8F93\u5165\u4FDD\u5B58\u6587\u4EF6\u540D",onInput:f=>n(t.id,f.currentTarget.value),onKeyDown:E,onClick:f=>f.stopPropagation()}),c("span",{class:"vb-ext-badge"},m)):c("div",{class:"vb-card-title",title:t.title||""},t.title||"\u672A\u547D\u540D\u89C6\u9891"),c("div",{class:"vb-meta"},c("span",{class:"vb-tag"},C),k>0&&c("span",{class:"vb-tag"},ct(k)),t.duration>0&&c("span",{class:"vb-tag"},ge(t.duration)),t.drmProtected&&c("span",{class:"vb-tag is-warn"},c(ke,{size:11})," DRM \u53D7\u4FDD\u62A4 \xB7 \u8DF3\u8FC7"),!t.drmProtected&&t.memoryCapped&&c("span",{class:"vb-tag is-warn"},"\u5DF2\u8FBE\u5185\u5B58\u4E0A\u9650"),!t.drmProtected&&t.cacheHits>0&&c("span",{class:"vb-tag is-boost"},"\u26A1 \u5DF2\u52A0\u901F\u64AD\u653E \xD7",t.cacheHits),!t.drmProtected&&h&&c("span",{class:"vb-tag is-ready"},"\u5DF2\u4FDD\u5B58")),!t.drmProtected&&c(j,null,c("div",{class:"vb-bar-track"},c("div",{class:`vb-bar-fill ${v?"is-downloading":p||h?"is-done":g?"is-queued":""}`,style:{width:`${N}%`}})),t.lastError&&c("div",{class:"vb-error"},"\u4E0B\u8F7D\u672A\u6210\u529F\uFF1A",t.lastError),c("div",{class:"vb-card-foot"},c("span",{class:"vb-status"},D),c("div",{class:"vb-card-actions"},p?c("button",{type:"button",class:`vb-primary-btn ${h?"is-saved":""}`,"data-action":"save-session","data-session-id":t.id,disabled:!!t.saving,onClick:$},h?c(X,{size:13}):c(ut,{size:13}),c("span",null,t.saving?"\u4FDD\u5B58\u4E2D...":h?"\u5DF2\u4FDD\u5B58 \xB7 \u518D\u5B58":"\u4FDD\u5B58\u5230\u672C\u5730")):v?c("button",{type:"button",class:"vb-primary-btn is-downloading","data-action":"cancel-download","data-session-id":t.id,onClick:F},c(dt,{size:12}),c("span",null,"\u53D6\u6D88\u4E0B\u8F7D")):c(j,null,c("button",{type:"button",class:`vb-ghost-btn ${g?"is-queued-ghost":""}`,"data-action":g?"cancel-queue":"queue-save","data-session-id":t.id,disabled:!!t.saving,title:"\u4E0D\u62A2\u5360\u5E26\u5BBD\uFF0C\u89C6\u9891\u81EA\u7136\u52A0\u8F7D\u5B8C\u540E\u81EA\u52A8\u4FDD\u5B58\u5230\u672C\u5730",onClick:q},c(Pt,{size:12}),c("span",null,g?"\u5DF2\u9884\u7EA6":"\u7F13\u5B58\u5B8C\u4FDD\u5B58")),c("button",{type:"button",class:`vb-primary-btn ${x?"":"is-unsupported"}`,"data-action":"fast-download","data-session-id":t.id,disabled:!x||!!t.saving,title:x?"\u7531\u63D2\u4EF6\u7ACB\u523B\u5168\u901F\u62C9\u53D6\u5B8C\u6574\u89C6\u9891\u5E76\u4FDD\u5B58\uFF0C\u540C\u65F6\u7528\u672C\u5730\u7F13\u5B58\u52A0\u901F\u64AD\u653E":"\u5F53\u524D\u89C6\u9891\u4F7F\u7528\u670D\u52A1\u7AEF\u79C1\u6709\u63A8\u9001\u6D41\uFF0C\u65E0\u6CD5\u4E3B\u52A8\u62C9\u53D6\u672A\u52A0\u8F7D\u533A\u95F4\uFF0C\u8BF7\u4F7F\u7528\u300C\u7F13\u5B58\u5B8C\u4FDD\u5B58\u300D",onClick:F},c(ut,{size:13}),c("span",null,x?"\u52A0\u901F\u4FDD\u5B58":"\u79C1\u6709\u6D41")))))))}function Pe({store:t,actions:e,onDragEnd:n}){let o=Z(null),i=Z({dragging:!1,moved:!1,justDragged:!1,startX:0,startY:0,startRight:20,startBottom:20});if(!t.shouldShowFloating.value)return null;let r=t.capturableSessions.value,a=t.primarySession.value;if(!a)return null;let l=t.expanded.value,d=t.toast.value,b=t.settings.value,u=a.bufferedRatio||0,_=Math.min(100,Math.round(u*100)),v=!!a.downloading,s=Math.min(100,Math.round((a.downloadRatio||0)*100)),p=!!(a.type==="direct"||a.ended||u>=.985||a.memoryCapped),x=!!(a.canFastDownload&&!a.memoryCapped),g=!!(a.queuedForSave&&!p&&!v),h=!!a.savedComplete,m=a.knownTotalBytes||a.totalBytes||0,C=m>0?ct(m):"\u76F4\u94FE\u89C6\u9891",k=(f,y={})=>{let M=t.sessions.value.find(V=>V.id===f),L=y.customFilename||(M?t.getEffectiveName(M):"\u89C6\u9891");e.onSave(f,y),t.showToast(y.partial?`\u5DF2\u5BFC\u51FA\u7247\u6BB5\uFF1A${L}`:`\u5DF2\u89E6\u53D1\u4FDD\u5B58\uFF1A${L}`)},R=(f,y={})=>{e.onFastDownload(f,y),t.showToast("\u6B63\u5728\u5168\u901F\u4E0B\u8F7D\u5E76\u52A0\u901F\u64AD\u653E\u7F13\u51B2...")},S=f=>{e.onCancelDownload(f),t.showToast("\u5DF2\u53D6\u6D88\u4E0B\u8F7D\uFF08\u5DF2\u4E0B\u6570\u636E\u7EE7\u7EED\u52A0\u901F\u64AD\u653E\uFF09")},$=(f,y={})=>{e.onQueueSave(f,y),t.showToast("\u5DF2\u9884\u7EA6\uFF1A\u7F13\u5B58\u5B8C\u5C06\u81EA\u52A8\u4FDD\u5B58\u5230\u672C\u5730")},F=f=>{e.onCancelQueue(f),t.showToast("\u5DF2\u53D6\u6D88\u9884\u7EA6\u4FDD\u5B58")},q=f=>{if(f.target.closest("button"))return;let y=o.current?.getRootNode()?.host;if(!y)return;let M=i.current;M.dragging=!0,M.moved=!1,M.startX=f.clientX,M.startY=f.clientY,M.startRight=parseInt(y.style.right||"20",10)||20,M.startBottom=parseInt(y.style.bottom||"20",10)||20;try{o.current.setPointerCapture(f.pointerId)}catch{}},E=f=>{let y=i.current;if(!y.dragging)return;let M=f.clientX-y.startX,L=f.clientY-y.startY;if((Math.abs(M)>4||Math.abs(L)>4)&&(y.moved=!0),!y.moved)return;let V=o.current?.getRootNode()?.host;if(!V)return;let Te=Math.max(16,window.innerWidth-220),$e=Math.max(16,window.innerHeight-64),Be=Math.min(Math.max(12,Math.round(y.startRight-M)),Te),Fe=Math.min(Math.max(12,Math.round(y.startBottom-L)),$e);V.style.right=`${Be}px`,V.style.bottom=`${Fe}px`},N=f=>{let y=i.current;if(y.dragging){y.dragging=!1;try{o.current?.releasePointerCapture(f.pointerId)}catch{}if(y.moved){let M=o.current?.getRootNode()?.host;if(M){let L=parseInt(M.style.right||"20",10)||20,V=parseInt(M.style.bottom||"20",10)||20;n({right:L,bottom:V})}y.justDragged=!0,setTimeout(()=>{y.justDragged=!1},90)}}},D=()=>{i.current.justDragged||t.toggleExpanded()};return c("div",{class:"vb-wrap"},d&&c("div",{class:"vb-toast",role:"status"},c(X,{size:13}),c("span",null,d)),l&&c("div",{class:"vb-panel",role:"dialog","aria-label":"Video Browser"},c("div",{class:"vb-panel-header"},c("div",{class:"vb-brand"},c("span",{class:"vb-brand-icon"},c(ye,{size:11})),c("span",{class:"vb-brand-title"},"Video Browser"),c("span",{class:"vb-count-badge"},r.length)),c("div",{class:"vb-header-actions"},c("button",{type:"button",class:"vb-icon-btn",title:"\u6E05\u7A7A\u5F53\u524D\u9875\u8BB0\u5F55",onClick:f=>{f.stopPropagation(),t.clearDrafts(),e.onClear()}},c(we,{size:13}),c("span",null,"\u6E05\u7A7A")),c("button",{type:"button",class:"vb-icon-btn",title:"\u6536\u8D77\u9762\u677F (Esc)",onClick:f=>{f.stopPropagation(),t.collapse()}},c(xe,{size:14})))),c("div",{class:"vb-list"},t.sessions.value.map(f=>c(Ce,{key:f.id,session:f,filenameValue:t.getEffectiveName(f),onFilenameChange:(y,M)=>t.setDraftName(y,M),onSave:k,onFastDownload:R,onCancelDownload:S,onQueueSave:$,onCancelQueue:F,editable:!0}))),c("div",{class:"vb-panel-footer"},c("label",{class:"vb-switch-row"},c("input",{type:"checkbox",class:"vb-switch-input",checked:!!b.autoSave,onChange:f=>e.onToggleSetting("autoSave",f.currentTarget.checked)}),c("span",{class:"vb-switch-track"}),c("span",null,"\u65B0\u89C6\u9891\u9ED8\u8BA4\u7F13\u5B58\u5B8C\u4FDD\u5B58")),c("span",{class:"vb-foot-hint"},"\u5355\u6E90\u96F6\u91CD\u590D \xB7 \u62D6\u62FD\u80F6\u56CA"))),c("div",{ref:o,class:`vb-pill ${l?"is-open":""}`,"data-action":"toggle-panel",onClick:D,onPointerDown:q,onPointerMove:E,onPointerUp:N,onPointerCancel:N},c(Se,{percent:v?s:a.type==="direct"?100:_,ready:p,saved:h,queued:g,size:28}),c("div",{class:"vb-pill-text"},c("span",{class:"vb-pill-main"},v?`\u5168\u901F\u4E0B\u8F7D ${s}%`:h?"\u5DF2\u5B8C\u6574\u4FDD\u5B58":g?`\u5DF2\u9884\u7EA6 \xB7 \u7F13\u51B2 ${_}%`:p?"\u89C6\u9891\u5DF2\u5C31\u7EEA":`\u6B63\u5728\u7F13\u51B2 ${_}%`),c("span",{class:"vb-pill-sub"},a.cacheHits>0?`\u26A1 \u52A0\u901F \xD7${a.cacheHits} \xB7 ${C}`:r.length>1?`${C} \xB7 \u5171 ${r.length} \u4E2A`:C)),c("button",{type:"button",class:`vb-pill-dl ${v?"is-downloading":h?"is-saved":g?"is-queued":""}`,"data-action":"quick-save",disabled:!!a.saving,onClick:f=>{f.stopPropagation();let y=(t.draftNames.value[a.id]||"").trim()||void 0;v?S(a.id):p?k(a.id,{customFilename:y}):x?R(a.id,{customFilename:y}):g?F(a.id):$(a.id,{customFilename:y})}},v?c(dt,{size:11}):p||x?h?c(X,{size:12}):c(ut,{size:12}):c(Pt,{size:12}),c("span",null,a.saving?"\u4FDD\u5B58\u4E2D":v?"\u53D6\u6D88":p?h?"\u5DF2\u4FDD\u5B58":"\u4FDD\u5B58":x?"\u52A0\u901F\u4FDD\u5B58":g?"\u5DF2\u9884\u7EA6":"\u7F13\u5B58\u5B8C\u4FDD\u5B58")),c("button",{type:"button",class:"vb-pill-close",title:"\u672C\u6B21\u9690\u85CF\u60AC\u6D6E\u6761","aria-label":"\u9690\u85CF",onClick:f=>{f.stopPropagation(),t.dismiss()}},c(dt,{size:12}))))}var Me=`:host {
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

.vb-tag.is-boost {
  background: rgba(6, 182, 212, 0.18);
  color: #22d3ee;
}

.vb-bar-fill.is-downloading {
  background: linear-gradient(90deg, #0284c7, #38bdf8);
}

.vb-primary-btn.is-downloading {
  background: linear-gradient(135deg, #475569, #334155);
  box-shadow: none;
}

.vb-pill-dl.is-downloading {
  background: linear-gradient(135deg, #475569, #334155);
}

.vb-ghost-btn.is-queued-ghost {
  background: rgba(217, 119, 6, 0.2);
  border-color: rgba(245, 158, 11, 0.45);
  color: #fbbf24;
}

.vb-ghost-btn {
  gap: 4px;
}

.vb-primary-btn.is-unsupported {
  background: rgba(71, 85, 105, 0.45);
  color: #94a3b8;
  box-shadow: none;
  cursor: not-allowed;
}
`;(function(){"use strict";if(window!==window.top||window.__VB_PANEL__)return;let e="video-browser-floating-root",n=be(),o={onSave:()=>{},onFastDownload:()=>{},onCancelDownload:()=>{},onQueueSave:()=>{},onCancelQueue:()=>{},onClear:()=>{},onToggleSetting:()=>{}},i=null,r=null;function a(_){let v=_&&typeof _.right=="number"?_.right:20,s=_&&typeof _.bottom=="number"?_.bottom:20,p=Math.max(16,window.innerWidth-220),x=Math.max(16,window.innerHeight-64);return{right:Math.min(Math.max(12,Math.round(v)),p),bottom:Math.min(Math.max(12,Math.round(s)),x)}}function l(){if(!i)return;let _=a(n.settings.value.panelPosition);i.style.right=`${_.right}px`,i.style.bottom=`${_.bottom}px`}function d(){if(i&&document.documentElement.contains(i)){l();return}if(!document.documentElement)return;i=document.createElement("div"),i.id=e;let _=i.attachShadow({mode:"open"}),v=document.createElement("style");v.textContent=Me,r=document.createElement("div"),_.appendChild(v),_.appendChild(r),document.documentElement.appendChild(i),l(),It(c(Pe,{store:n,actions:{onSave:(s,p)=>o.onSave(s,p),onFastDownload:(s,p)=>o.onFastDownload(s,p),onCancelDownload:s=>o.onCancelDownload(s),onQueueSave:(s,p)=>o.onQueueSave(s,p),onCancelQueue:s=>o.onCancelQueue(s),onClear:()=>o.onClear(),onToggleSetting:(s,p)=>o.onToggleSetting(s,p)},onDragEnd:s=>{n.setSettings({panelPosition:s}),o.onToggleSetting("panelPosition",s)}}),r)}function b(){r&&It(null,r),i&&i.parentNode&&i.parentNode.removeChild(i),i=null,r=null}H(()=>{n.shouldShowFloating.value?d():b()}),H(()=>{n.settings.value.panelPosition,l()});let u=()=>{n.setFullscreen(!!(document.fullscreenElement||document.webkitFullscreenElement))};document.addEventListener("fullscreenchange",u),document.addEventListener("webkitfullscreenchange",u),window.addEventListener("resize",l),window.addEventListener("keydown",_=>{_.key==="Escape"&&n.expanded.value&&n.collapse()}),window.__VB_PANEL__={configure(_){o={...o,..._}},update(_,v){Array.isArray(_)&&n.setSessions(_),v&&n.setSettings(v)},expand(){n.dismissed.value=!1,n.expanded.value=!0}}})();})();
