(()=>{var x,Ut,Ft,U,Tt,ht,qt,_t,Vt,$t,Bt,Ne,rt=Symbol.for("pv"),bt={},gt=[],je=/^m(i|n|o|s|text|space)$/,Wt=Array.isArray,Et=gt.slice,Q=Object.assign;function W(t){t&&t.parentNode&&t.remove()}function Qt(t,e,n){var o,i,r,a={},l=arguments.length;for(r in e)r=="key"?o=e[r]:r=="ref"&&typeof t!="function"?i=e[r]:a[r]=e[r];return l>2&&(a.children=l>3?Et.call(arguments,2):n),it(t,a,o,i,null)}function it(t,e,n,o,i){var r={type:t,props:e,key:n,ref:o,__k:null,__:null,__b:0,__e:null,__c:null,constructor:rt,__v:i||++Ut,__i:-1,__u:0};return!i&&x.vnode&&x.vnode(r),r}function N(t){return t.children}function Z(t,e){this.props=t,this.context=e,this.__g=0}function Y(t,e){if(e!=null){for(var n;e<t.__k.length;e++)if((n=t.__k[e])&&n.__e)return n.__e;if(typeof t.type!="function"||t.props.__P)return null}return t.__&&Y(t.__,t.__i+1)}function zt(t){(8&t.__g||(t.__g|=8,U.push(t),ht++))&&Tt==x.debounceRendering||((Tt=x.debounceRendering)||queueMicrotask)(Yt)}function Yt(){try{for(var t,e,n,o,i,r,a,l=1;U.length;)if(x.__k&&x.__k(),U.length>l&&U.sort(qt),t=U.shift(),l=U.length,t&&8&t.__g&&(i=t.__P)&&(o=(e=t.__v).__e,r=[],a=[],(n=Q({constructor:rt},e)).__v=e.__v+1,x.vnode&&x.vnode(n),Dt(i,n,e,t.__n,i.namespaceURI,32&e.__u?[o]:null,r,o||Y(e),32&e.__u,a),n.__v=e.__v,n.__.__k[n.__i]=n,Kt(r,n,a),e.__=e.__e=null,n.__e!=o))for(;(n=n.__)&&n.__c&&!n.props.__P;)n.__e=null,n.__k.some(function(d){return d&&(n.__e=d.__e)})}finally{(ht=U.length)&&(Tt||queueMicrotask)(Yt)}}function Xt(t,e,n,o,i,r,a,l,d,v,u){var _,h,s,f,w,y,m,b=o.__k||gt;for(Wt(e)||(e=[e]),d=Ie(n,e,b,d,y=e.length),_=0;_<y;_++)(s=n.__k[_])!=null&&(h=~s.__i&&b[s.__i]||bt,s.__i=_,m=Dt(t,s,h,i,r,a,l,d,v,u),f=s.__e,(h.ref!=s.ref||8&h.__u)&&(h.ref&&Nt(h.ref,null,s,h),s.ref&&u.push(s.ref,s.__c||f,s)),w=w||f,!(4&s.__u)||s.__v&&d&&d==h.__e&&typeof s.type=="function"?typeof s.type=="function"&&m!==void 0?d=m:f&&(d=f.nextSibling):d=Gt(s,d,t,!h.__v),h.__&&(h.__=h.__e=null),s.__u&=-21);return n.__e=w,d}function Ie(t,e,n,o,i){var r,a,l,d,v,u,_,h,s,f=n.length,w=f,y=0,m=0,b=t.__k=Array(i);for(r=0;r<i;r++)(a=e[r])!=null&&typeof a!="boolean"&&typeof a!="function"?(typeof a!="object"||a.constructor===String?a=b[r]=it(null,a):Wt(a)?a=b[r]=it(N,{children:a}):a.constructor===rt&&a.__b?a=b[r]=it(a.type,a.props,a.key,a.ref,a.__v):b[r]=a,d=r+y,a.__=t,a.__b=t.__b+1,l=null,~(v=a.__i=Re(a,n,d,w))&&(w--,(l=n[v])&&(l.__u|=2)),l&&l.__v?(a.__u|=16,v==d-1?y--:v==d+1?y++:v!=d&&(v>d?y--:y++,m=1)):(~v||(i>f?y--:i<f&&y++),typeof a.type!="function"&&(a.__u|=4))):b[r]=null;if(m){for(u=[],_=[],r=0;r<i;r++)if((a=b[r])&&16&a.__u){for(y=0,h=u.length;y<h;)u[s=y+h>>1]<a.__i?y=s+1:h=s;u[y]=a.__i,_[r]=y+1}for(y=u.length;r--;)_[r]&&(_[r]==y?y--:b[r].__u|=4)}if(w)for(r=0;r<f;r++)!(l=n[r])||2&l.__u||(l.__e==o&&(o=Y(l)),jt(l,l));return o}function Gt(t,e,n,o){var i,r,a,l,d;if(typeof t.type=="function"){if(t.props.__P)return e;if(i=t.__k)for(r=0;r<i.length;r++)(a=i[r])&&(a.__=t,e=Gt(a,e,n,!1));return e}for(e&&!e.parentNode&&(e=Y(t))&&!e.parentNode&&(e=null),l=t.__e,d=e;d&&d.nodeType==8;)d=d.nextSibling;for(l!=d&&(!o&&n.moveBefore&&l.parentNode?n.moveBefore(l,e):n.insertBefore(l,e||null)),e=l;(e=e&&e.nextSibling)&&e.nodeType==8&&!e.data.startsWith("$s"););return e}function Re(t,e,n,o){var i,r=t.key,a=t.type,l=e[n],d=l&&!(2&l.__u);if(l===null&&r==null||d&&r==l.key&&a==l.type)return n;if(o>(d?1:0)){for(i=n-1;i>=0;i--)if((l=e[i])&&!(2&l.__u)&&r==l.key&&a==l.type)return i;for(i=n+1;i<e.length;i++)if((l=e[i])&&!(2&l.__u)&&r==l.key&&a==l.type)return i}return-1}function Ot(t,e,n){n==null&&(n=""),e[0]=="-"?t.setProperty(e,n):t[e]=n}function pt(t,e,n,o,i){var r,a;if(e=="style")if(typeof n=="string")t.style.cssText=n;else{if(typeof o=="string"&&(t.style.cssText=o=""),o)for(e in o)n&&e in n||Ot(t.style,e);if(n)for(e in n)o&&n[e]===o[e]||Ot(t.style,e,n[e])}else if(e[0]=="o"&&e[1]=="n")typeof n!="function"&&(n=null),(t.__e||(t.__e={}))[e]=n,n&&typeof o=="function"||(a=Bt[e]||(Bt[e]=Ae(e)),(t.__a||(t.__a={}))[e]=$t,r=e!=(e=e.replace(Vt,"$1")),(e=e.slice(2))[0]<"a"&&(e=e.toLowerCase()),n?t.addEventListener(e,a,r):t.removeEventListener(e,a,r));else{if(i=="http://www.w3.org/2000/svg")e=e.replace(/xlink(H|:h)/,"h").replace(/sName$/,"s");else if(e!="width"&&e!="height"&&e!="href"&&e!="list"&&e!="form"&&e!="tabIndex"&&e!="download"&&e!="rowSpan"&&e!="colSpan"&&e!="role"&&e!="popover"&&e in t)try{return void(t[e]=n??"")}catch{}if(typeof n=="function")return;n==null||n===!1&&e[4]!="-"?t.removeAttribute(e):t.setAttribute(e,e=="popover"&&n==1?"":n)}}function Ae(t){return function(e){var n=this.__e;if(n){if(n=n[t],e[_t]==null)e[_t]=$t++;else if(e[_t]<this.__a[t])return;return n(x.event?x.event(e):e)}}}function Dt(t,e,n,o,i,r,a,l,d,v){var u,_,h,s,f,w,y,m,b,S,k,R,C,M,j,z,E,A,D=e.type;if(e.constructor!==rt)return null;128&n.__u&&(d=32&n.__u,u=n.__c.__z)&&(e.__u|=d,_=r=[],u.nodeType==8?l=vt(u,r):r.push(u),l=r[0]||l),(u=x.__b)&&u(e);t:if(typeof D=="function"){h=a.length;try{if(m=e.props,b=(u=D.prototype)&&u.render,S=(u=D.contextType)&&o[u.__c],k=u?S?S.props.value:u.__:o,(s=n.__c)?(e.__c=s,2&s.__g&&(s.__g|=1)):(b?e.__c=s=new D(m,k):(e.__c=s=new Z(m,k),s.constructor=D,s.render=Le),S&&S.sub(s),s.state||(s.state={}),s.__n=o,s.__g|=8,s.__h=[],s.__k=[]),b&&(s.__s||(s.__s=s.state),D.getDerivedStateFromProps&&(s.__s==s.state&&(s.__s=Q({},s.__s)),Q(s.__s,D.getDerivedStateFromProps(m,s.__s)))),f=s.props,w=s.state,s.__v=e,n.__c){if(m!==f&&b&&!D.getDerivedStateFromProps&&s.componentWillReceiveProps&&s.componentWillReceiveProps(m,k),e.__v==n.__v&&!(8&s.__g)||!(4&s.__g)&&s.shouldComponentUpdate&&s.shouldComponentUpdate(m,s.__s,k)===!1){e.__v!=n.__v&&(s.props=m,s.state=s.__s,s.__g&=-9),e.__e=n.__e,e.__k=n.__k,e.__k.some(function(F){F&&(F.__=e)}),gt.push.apply(s.__h,s.__k),s.__k=[],s.__h.length&&a.push(s),l=Y(n);break t}s.componentWillUpdate&&s.componentWillUpdate(m,s.__s,k),b&&s.componentDidUpdate&&s.__h.push(function(){s.componentDidUpdate(f,w,y)})}else b&&!D.getDerivedStateFromProps&&s.componentWillMount&&s.componentWillMount(),b&&s.componentDidMount&&s.__h.push(s.componentDidMount);s.context=k,s.props=m,s.__P=t,s.__g&=-5,R=x.__r,C=b?1:25;do s.__g&=-9,R&&R(e),u=s.render(s.props,s.state=s.__s,s.context);while(8&s.__g&&--C);b&&(gt.push.apply(s.__h,s.__k),s.__k=[]),s.state=s.__s,s.getChildContext&&(o=Q({},o,s.getChildContext())),b&&n.__c&&s.getSnapshotBeforeUpdate&&(y=s.getSnapshotBeforeUpdate(f,w)),M=u&&u.type===N&&u.key==null?u.props.children:u,m.__P&&(u=l,i=(t=m.__P).namespaceURI,d=r=null,n.props&&n.props.__P!=t&&(n.__k.some(function(F){F&&jt(F,F)}),n.__k=null),l=n.__k&&Y(n,0)),l=Xt(t,M,e,n,o,i,r,a,l,d,v),m.__P&&(e.__e=null,l=u),e.__u&=-161,_&&_.some(W),s.__h.length&&a.push(s),1&s.__g&&(s.__g&=-4)}catch(F){if(a.length=h,e.__v=null,d||r)if(F&&F.then){if(e.__u|=128|d,r){for(~(E=r.indexOf(l||void 0))||(E=r.length);(A=r[E-1])&&A.nodeType==8;)E--;for(;E<r.length;E++)if(A=r[E])if(r[E]=null,j){if(A==z)break}else{if(A.nodeType!=8)break;A.data.startsWith("$s")&&(z=vt(j=A))}}if(!j){for(;l&&l.nodeType==8&&l.nextSibling;)l=l.nextSibling;j=l}(u=vt(j=e.__c.__z||(e.__c.__z=j)))?(e.__e=j,l=u):e.__e=l,l=l&&l.nextSibling}else r&&r.some(W);else e.__e=n.__e;e.__k||(e.__k=n.__k||[]),e.__k.some(function(g){g&&(g.__=e)}),F&&F.then||Zt(e),(u=n.__c)&&u.__v!=e&&((e.__c=u).__v=e),x.__e(F,e,n)}}else l=e.__e=He(n.__e,e,n,o,i,r,a,d,v,t);return(u=x.diffed)&&u(e),l}function vt(t,e){if(t&&t.nodeType==8&&t.data.startsWith("$s"))for(var n=1;t=t.nextSibling;){if(t.nodeType==8){if(t.data.startsWith("$s"))n++;else if(t.data.startsWith("/$s")&&!--n)return t}e&&e.push(t)}}function Zt(t){t&&(t.__c&&(t.__c.__g|=4),t.__k&&t.__k.some(Zt))}function Kt(t,e,n){for(var o=0;o<n.length;)Nt(n[o++],n[o++],n[o++]);x.__c&&x.__c(e,t),t.some(function(i){try{t=i.__h,i.__h=[],t.some(function(r){r.call(i)})}catch(r){x.__e(r,i.__v)}})}function He(t,e,n,o,i,r,a,l,d,v){var u,_,h,s,f,w,y,m,b=n.props||bt,S=e.props,k=e.type;if(k=="svg"?i="http://www.w3.org/2000/svg":k=="math"?i="http://www.w3.org/1998/Math/MathML":i||(i="http://www.w3.org/1999/xhtml"),r){for(u=0;u<r.length;u++)if((f=r[u])&&(k?f.localName==k:f.nodeType==3)){t=f,r[u]=null;break}}if(!t){if(m=v.ownerDocument||document,!k)return m.createTextNode(S);t=m.createElementNS(i,k,S.is?S:v),l&&(x.__m&&x.__m(e,r),l=!1),r=null}if(k){if(v=k=="template"&&t.content||t,r=k=="textarea"&&S.defaultValue!=null?null:r&&Et.call(v.childNodes),!l&&r)for(b={},u=0;u<t.attributes.length;u++)b[(f=t.attributes[u]).name]=f.value;for(u in b)f=b[u],u=="dangerouslySetInnerHTML"?h=f:u=="children"||u in S||u=="value"&&"defaultValue"in S||u=="checked"&&"defaultChecked"in S||pt(t,u,null,f,i);for(u in S)f=S[u],u=="children"?s=f:u=="dangerouslySetInnerHTML"?_=f:u=="value"?w=f:u=="checked"?y=f:l&&typeof f!="function"||b[u]===f||pt(t,u,f,b[u],i);_?(l||h&&(_.__html==h.__html||_.__html==t.innerHTML)||(t.innerHTML=_.__html),e.__k=[]):(h&&(t.textContent=""),(k=="foreignObject"||i=="http://www.w3.org/1998/Math/MathML"&&je.test(k))&&(i="http://www.w3.org/1999/xhtml"),Xt(v,s,e,n,o,i,r,a,r?r[0]:n.__k&&Y(n,0),l,d),r&&r.some(W)),l&&k!="textarea"||(u="value",k=="progress"&&w==null?t.removeAttribute(u):w==null||w===t[u]&&(k!="progress"||w)||pt(t,u,w,b[u],i),u="checked",y!=null&&y!=t[u]&&pt(t,u,y,b[u],i))}else b===S||l&&t.data==S||(t.data=S);return t}function Nt(t,e,n,o){try{typeof t=="function"?e?e.__x=t(e)||1:o&&(o=o.__c||o.__e)&&(e=o.__x)&&(o.__x=null,typeof e=="function"?e():t(null)):t.current=e}catch(i){x.__e(i,n)}}function jt(t,e,n){var o,i,r,a;if(x.unmount&&x.unmount(t),!(o=t.ref)||o.current&&o.current!=t.__e||Nt(o,null,e,t),o=t.__c){if(o.componentWillUnmount)try{o.componentWillUnmount()}catch(l){x.__e(l,e)}o.__P=o.__n=null}if(o=t.__k)for(a=0;a<o.length;a++)o[a]&&jt(o[a],e,typeof t.type!="function"||n&&!t.props.__P);n||((o=t.__c)&&(o=o.__z)&&(i=vt(o,r=[]))&&(o==t.__e&&r.some(W),W(i),W(o)),W(t.__e)),t.__e=t.__c=t.__=null}function Le(t,e,n){return this.constructor(t,n)}function It(t,e){var n,o,i,r;x.__&&x.__(t,e),e.nodeType==9&&(e=e.documentElement),o=(n=t&&32&t.__u)?null:e.__k,e.__k=it(N,{children:[t]}),i=[],r=[],Dt(e,e.__k,o||bt,bt,e.namespaceURI,o?null:e.firstChild?Et.call(e.childNodes):null,i,o?o.__e:e.firstChild,n,r),Kt(i,e.__k,r),e.__k.props.children=null}x={__e:function(t,e,n,o){for(var i,r,a;e=e.__;)if((i=e.__c)&&(e=i.__v)&&!(1&i.__g)){i.__g|=4;try{if((a=(r=i.constructor)&&r.getDerivedStateFromError)&&i.setState(r.getDerivedStateFromError(t)),i.componentDidCatch&&(i.componentDidCatch(t,o||{}),a=1),a&&8&i.__g)return void(i.__g|=2)}catch(l){t=l}}throw ht=0,t}},Ut=0,Ft=function(t){return t!=null&&t.constructor===rt},Z.prototype.setState=function(t,e){var n=this.__s;n&&n!=this.state||(n=this.__s=Q({},this.state)),typeof t=="function"&&(t=t(Q({},n),this.props)),t&&(Q(n,t),this.__v&&(e&&this.__k.push(e),zt(this)))},Z.prototype.forceUpdate=function(t){this.__v&&(this.__g|=4,t&&this.__h.push(t),zt(this))},Z.prototype.render=N,U=[],ht=0,qt=function(t,e){return t.__v.__b-e.__v.__b},_t=Symbol(),Vt=/(PointerCapture)$|Capture$/i,$t=0,Bt={},Ne=0;var ae,K,Jt,ze=Object.is,Rt=0,se=[],mt=[],$=x,te=$.__r,ee=$.diffed,ne=$.__c,oe=$.unmount;function Oe(t){var e=ae++;$.__h&&$.__h(K,e,Rt||t),Rt=0;var n=K.__H||(K.__H={__:[],__h:[]});return n.__[e]||(n.__[e]={})}function J(t){return Rt=5,yt(function(){return{current:t}},[])}function yt(t,e){var n=Oe(7);return Ve(n.__H,e)&&(n.__=t(),n.__H=e),n.__}function le(t){for(var e,n=[],o=function(){try{at(e)}catch(i){t?$.__e(i,{__:(e=e.__P)&&e.__v}):(e.__c=function(){throw i},n.push(e))}};e=mt.shift();)o();mt=n}function Ue(){var t;do for(le(1);t=se.shift();){var e=t.__H;if(t.__P&&e)try{e.__h.some(at),e.__h.some(At),e.__h=[]}catch(n){e.__h=[],$.__e(n,t.__v)}}while(mt.length)}$.__k=le,$.__r=function(t){te&&te(t);var e=t.__c,n=e.__H;n&&(K==e?e.__h=[]:(n.__h.some(at),n.__h.some(At)),n.__h=[],n.__.some(function(o){o.__N&&(o.__=o.__N),o.u=o.__N=void 0})),K=e,ae=0},$.diffed=function(t){ee&&ee(t);var e=t.__c;e&&e.__H&&(e.__H.__h.length&&re(se.push(e)),e.__H.__.some(function(n){n.u&&(n.__H=n.u)})),K=null},$.__c=function(t,e){e.some(function(n){try{n.__h.some(at),n.__h=n.__h.filter(function(o){return!o.__||At(o)})}catch(o){n.__h=[function(){throw o}]}}),ne&&ne(t,e)},$.unmount=function(t){oe&&oe(t);var e,n,o=t.__c;o&&o.__H&&(o.__H.__.some(function(i){try{if(i.__P&&i.__c){if(n===void 0){for(n=t.__;n&&(!n.__c||!n.__c.__P);)n=n.__;n=n&&n.__c}i.__P=n,re(mt.push(i))}else at(i)}catch(r){e=r}}),o.__H=void 0,e&&$.__e(e,o.__v))};var ie=typeof requestAnimationFrame=="function";function qe(t){var e=function(){clearTimeout(n),ie&&cancelAnimationFrame(o),setTimeout(t)},n=setTimeout(e,35),o=ie&&requestAnimationFrame(e)}function re(t){t!=1&&Jt==$.requestAnimationFrame||((Jt=$.requestAnimationFrame)||qe)(Ue)}function at(t){var e=t.__c;typeof e=="function"&&(t.__c=void 0,e())}function At(t){t.__c=t.__()}function Ve(t,e){return!t||t.length!=e.length||e.some(function(n,o){return!ze(n,t[o])})}var We=Symbol.for("preact-signals");function St(){if(L>1)L--;else{var t,e=!1;for((function(){var i=wt;for(wt=void 0;i!==void 0;){var r=i.S;if(r.v===i.v)for(var a=r.t;a!==void 0;a=a.x)a.i===i.i&&(a.i=r.i);i=i.o}})();lt!==void 0;){var n=lt;for(lt=void 0,xt++;n!==void 0;){var o=n.u;if(n.u=void 0,n.f&=-3,!(8&n.f)&&ue(n))try{n.c()}catch(i){e||(t=i,e=!0)}n=o}}if(xt=0,L--,e)throw t}}function tt(t){if(L>0)return t();Ht=++Qe,L++;try{return t()}finally{St()}}var st,P=void 0;function ct(t){var e=P,n=st;P=void 0,st=void 0;try{return t()}finally{P=e,st=n}}var lt=void 0,L=0,xt=0,Qe=0,Ht=0,wt=void 0,kt=0;function ce(t){if(P!==void 0){var e=t.n;if(e===void 0||e.t!==P)return e={i:0,S:t,p:P.s,n:void 0,t:P,e:void 0,x:void 0,r:e},P.s!==void 0&&(P.s.n=e),P.s=e,t.n=e,32&P.f&&t.S(e),e;if(e.i===-1)return e.i=0,e.n!==void 0&&(e.n.p=e.p,e.p!==void 0&&(e.p.n=e.n),e.p=P.s,e.n=void 0,P.s.n=e,P.s=e),e}}function B(t,e){this.v=t,this.i=0,this.n=void 0,this.t=void 0,this.l=0,this.W=e?.watched,this.Z=e?.unwatched,this.name=e?.name}B.prototype.brand=We;B.prototype.h=function(){return!0};B.prototype.S=function(t){var e=this,n=this.t;n!==t&&t.e===void 0&&(t.x=n,this.t=t,n!==void 0?n.e=t:ct(function(){var o;(o=e.W)==null||o.call(e)}))};B.prototype.U=function(t){var e=this;if(this.t!==void 0){var n=t.e,o=t.x;n!==void 0&&(n.x=o,t.e=void 0),o!==void 0&&(o.e=n,t.x=void 0),t===this.t&&(this.t=o,o===void 0&&ct(function(){var i;(i=e.Z)==null||i.call(e)}))}};B.prototype.subscribe=function(t){var e=this;return H(function(){var n=e.value;ct(function(){return t(n)})},{name:"sub"})};B.prototype.valueOf=function(){return this.value};B.prototype.toString=function(){return this.value+""};B.prototype.toJSON=function(){return this.value};B.prototype.peek=function(){var t=this;return ct(function(){return t.value})};Object.defineProperty(B.prototype,"value",{get:function(){var t=ce(this);return t!==void 0&&(t.i=this.i),this.v},set:function(t){if(t!==this.v){if(xt>100)throw new Error("Cycle detected");(function(n){L!==0&&xt===0&&n.l!==Ht&&(n.l=Ht,wt={S:n,v:n.v,i:n.i,o:wt})})(this),this.v=t,this.i++,kt++,L++;try{for(var e=this.t;e!==void 0;e=e.x)e.t.N()}finally{St()}}}});function I(t,e){return new B(t,e)}function ue(t){for(var e=t.s;e!==void 0;e=e.n)if(e.S.i!==e.i||!e.S.h()||e.S.i!==e.i)return!0;return!1}function de(t){for(var e=t.s;e!==void 0;e=e.n){var n=e.S.n;if(n!==void 0&&(e.r=n),e.S.n=e,e.i=-1,e.n===void 0){t.s=e;break}}}function fe(t){for(var e=t.s,n=void 0;e!==void 0;){var o=e.p;e.i===-1?(e.S.U(e),o!==void 0&&(o.n=e.n),e.n!==void 0&&(e.n.p=o)):n=e,e.S.n=e.r,e.r!==void 0&&(e.r=void 0),e=o}t.s=n}function X(t,e){B.call(this,void 0,e),this.x=t,this.s=void 0,this.g=kt-1,this.f=4}X.prototype=new B;X.prototype.h=function(){if(this.f&=-3,1&this.f)return!1;if((36&this.f)==32||(this.f&=-5,this.g===kt))return!0;if(this.g=kt,this.f|=1,this.i>0&&!ue(this))return this.f&=-2,!0;var t=P;try{de(this),P=this;var e=this.x();(16&this.f||this.v!==e||this.i===0)&&(this.v=e,this.f&=-17,this.i++)}catch(n){this.v=n,this.f|=16,this.i++}return P=t,fe(this),this.f&=-2,!0};X.prototype.S=function(t){if(this.t===void 0){this.f|=36;for(var e=this.s;e!==void 0;e=e.n)e.S.S(e)}B.prototype.S.call(this,t)};X.prototype.U=function(t){if(this.t!==void 0&&(B.prototype.U.call(this,t),this.t===void 0)){this.f&=-33;for(var e=this.s;e!==void 0;e=e.n)e.S.U(e)}};X.prototype.N=function(){if(!(2&this.f)){this.f|=6;for(var t=this.t;t!==void 0;t=t.x)t.t.N()}};Object.defineProperty(X.prototype,"value",{get:function(){if(1&this.f)throw new Error("Cycle detected");var t=ce(this);if(this.h(),t!==void 0&&(t.i=this.i),16&this.f)throw this.v;return this.v}});function q(t,e){return new X(t,e)}function pe(t){var e=t.j;if(t.j=void 0,typeof e=="function"){L++;var n=P;P=void 0;try{e()}catch(o){throw t.f&=-2,t.f|=8,Lt(t),o}finally{P=n,St()}}}function Lt(t){for(var e=t.s;e!==void 0;e=e.n)e.S.U(e);t.x=void 0,t.s=void 0,pe(t)}function Ye(t){if(P!==this)throw new Error("Out-of-order effect");fe(this),P=t,this.f&=-2;try{8&this.f&&Lt(this)}finally{St()}}function et(t,e){this.x=t,this.j=void 0,this.s=void 0,this.u=void 0,this.f=32,this.name=e?.name,st&&st.push(this)}et.prototype.c=function(){var t=this.S();try{if(8&this.f||this.x===void 0)return;var e=this.x();typeof e=="function"&&(this.j=e)}finally{t()}};et.prototype.S=function(){if(1&this.f)throw new Error("Cycle detected");this.f|=1,this.f&=-9,pe(this),de(this),L++;var t=P;return P=this,Ye.bind(this,t)};et.prototype.N=function(){2&this.f||(this.f|=2,this.u=lt,lt=this)};et.prototype.d=function(){this.f|=8,1&this.f||Lt(this)};et.prototype.dispose=function(){this.d()};function H(t,e){var n=new et(t,e);try{n.c()}catch(i){throw n.d(),i}var o=n.d.bind(n);return o[Symbol.dispose]=o,o}var _e,Pt,Ct,Xe=typeof window<"u"&&!!window.__PREACT_SIGNALS_DEVTOOLS__;var ve=[];H(function(){_e=this.N})();function nt(t,e){x[t]=e.bind(null,x[t]||function(){})}function ut(t){if(Ct){var e=Ct;Ct=void 0,e()}Ct=t&&t.S()}function he(t){var e=this,n=t.data,o=Ze(n);o.name="ReactiveDom",o.value=n;var i=yt(function(){for(var l=e,d=e.__v;d=d.__;)if(d.__c){d.__c.__$f|=4;break}var v=q(function(){var s=o.value.value;return s===0?0:s===!0?"":s||""}),u=q(function(){return!Array.isArray(v.value)&&!Ft(v.value)}),_=H(function(){if(this.N=be,u.value){var s=v.value;l.__v&&l.__v.__e&&l.__v.__e.nodeType===3&&(l.__v.__e.data=s)}}),h=e.__$u.d;return e.__$u.d=function(){_(),h.call(this)},[u,v]},[]),r=i[0],a=i[1];return r.value?a.peek():a.value}he.displayName="ReactiveTextNode";Object.defineProperties(B.prototype,{constructor:{configurable:!0,value:Qt(N,null).constructor},type:{configurable:!0,value:he},props:{configurable:!0,get:function(){var t=this;return{data:{get value(){return t.value}}}}},__b:{configurable:!0,value:1}});nt("__b",function(t,e){if(ut(),Pt=void 0,typeof e.type=="string"){var n,o=e.props;for(var i in o)if(i!=="children"){var r=o[i];r instanceof B&&(n||(e.__np=n={}),n[i]=r,o[i]=r.peek())}}t(e)});nt("__r",function(t,e){if(t(e),e.type!==N){ut();var n,o=e.__c;o&&(o.__$f&=-2,(n=o.__$u)===void 0&&(o.__$u=n=(function(i,r){var a;return H(function(){a=this},{name:r}),a.c=i,a})((function(i){return function(){var r;Xe&&((r=this.y)==null||r.call(this)),i.__$f|=1,i.setState({})}})(o),typeof e.type=="function"?e.type.displayName||e.type.name:""))),Pt=o,ut(n)}});nt("__e",function(t,e,n,o){ut(),Pt=void 0,t(e,n,o)});nt("diffed",function(t,e){ut(),Pt=void 0;var n;if(typeof e.type=="string"&&(n=e.__e)){var o=e.__np,i=e.props,r=n.U;if(r)for(var a in r){var l=r[a];l===void 0||o&&a in o||(l.d(),r[a]=void 0)}if(o){r||(r={},n.U=r);for(var d in o){var v=r[d],u=o[d];v===void 0?(v=Ge(n,d,u,i),r[d]=v):v.o(u,i)}}}t(e)});function Ge(t,e,n,o){var i=e in t&&t.ownerSVGElement===void 0,r=I(n);return{o:function(a,l){r.value=a,o=l},d:H(function(){this.N=be;var a=r.value.value;o[e]!==a&&(o[e]=a,i?t[e]=a:a!=null&&(a!==!1||e[4]==="-")?t.setAttribute(e,a):t.removeAttribute(e))})}}nt("unmount",function(t,e){if(typeof e.type=="string"){var n=e.__e;if(n){var o=n.U;if(o){n.U=void 0;for(var i in o){var r=o[i];r&&r.d()}}}var a=e.__np;if(a){var l=e.props;for(var d in a)l[d]=a[d]}e.__np=void 0}else{var v=e.__c;if(v){v.__$f|=8;var u=v.__$u;u&&(v.__$u=void 0,u.d())}}t(e)});nt("__h",function(t,e,n,o){o<3&&(e.__$f|=2),t(e,n,o)});Z.prototype.shouldComponentUpdate=function(t,e){if(this.__R)return!0;var n=this.__$u,o=n&&n.s!==void 0;for(var i in e)return!0;if(this.__f||typeof this.u=="boolean"&&this.u===!0){var r=2&this.__$f;if(!(o||r||4&this.__$f)||1&this.__$f)return!0}else if(!(o||4&this.__$f)||3&this.__$f)return!0;for(var a in t)if(a!=="__source"&&t[a]!==this.props[a])return!0;for(var l in this.props)if(!(l in t))return!0;return!1};function Ze(t,e){return yt(function(){return I(t,e)},[])}var Ke=function(t){queueMicrotask(function(){queueMicrotask(t)})};function Je(){tt(function(){for(var t;t=ve.shift();)_e.call(t)})}function be(){ve.push(this)===1&&(x.requestAnimationFrame||Ke)(Je)}function ge(t={}){let e=I([]),n=I({autoSave:!1,autoMuxFmp4:!0,showFloatingPanel:!1,maxMemoryMB:0,panelPosition:null,...t}),o=I(!1),i=I(!1),r=I(!1),a=I(""),l=I({}),d=null,v=q(()=>e.value.filter(C=>!C.drmProtected)),u=q(()=>v.value[0]||null),_=q(()=>!!n.value.showFloatingPanel&&!i.value&&!r.value&&v.value.length>0);function h(C){if(!Array.isArray(C))return;let M=e.value.length;tt(()=>{i.value&&C.length>M&&(i.value=!1),e.value=C})}function s(C){C&&(n.value={...n.value,...C})}function f(C,M){l.value={...l.value,[C]:M}}function w(C){let M=l.value[C.id];return typeof M=="string"?M:C.title||"\u672A\u547D\u540D\u89C6\u9891"}function y(){l.value={}}function m(C,M=2600){a.value=C,d&&clearTimeout(d),d=setTimeout(()=>{a.value="",d=null},M),d&&typeof d.unref=="function"&&d.unref()}function b(){o.value=!o.value}function S(){o.value=!1}function k(){tt(()=>{i.value=!0,o.value=!1})}function R(C){r.value=!!C}return{sessions:e,settings:n,expanded:o,dismissed:i,isFullscreen:r,toast:a,draftNames:l,capturableSessions:v,primarySession:u,shouldShowFloating:_,setSessions:h,setSettings:s,setDraftName:f,getEffectiveName:w,clearDrafts:y,showToast:m,toggleExpanded:b,collapse:S,dismiss:k,setFullscreen:R}}function dt(t){if(!t||t<=0)return"0 B";let e=["B","KB","MB","GB"],n=0,o=t;for(;o>=1024&&n<e.length-1;)o/=1024,n++;return`${o.toFixed(o>=100||n===0?0:1)} ${e[n]}`}function me(t){if(!t||!Number.isFinite(t)||t<=0)return"--:--";let e=Math.floor(t),n=Math.floor(e/3600),o=Math.floor(e%3600/60),i=e%60,r=String(o).padStart(2,"0"),a=String(i).padStart(2,"0");return n>0?`${n}:${r}:${a}`:`${r}:${a}`}function ye(t){if(!t||t.type==="direct")return".mp4";let n=(t.tracks||[]).filter(r=>r.totalBytes>0);return n.length===0||n.every(r=>r.isFmp4)?".mp4":n.some(r=>(r.mimeType||"").toLowerCase().includes("webm"))?".webm":".mp4"}function xe(t){let n=(t&&t.tracks||[]).filter(i=>i.totalBytes>0);if(n.length===0)return t?.type==="direct"?"\u76F4\u94FE MP4":"MSE \u6D41";let o=[...new Set(n.map(i=>i.kind).filter(i=>i!=="unknown"))];return o.includes("video")&&o.includes("audio")?"\u97F3\u89C6\u9891\u53CC\u8F68":o.includes("video")?"\u89C6\u9891\u8F68":o.includes("audio")?"\u97F3\u9891\u8F68":"MSE \u6D41"}var tn=Symbol.for("pv"),en=0;function c(t,e,n,o,i,r){e||(e={});var a,l,d=e;if("ref"in d&&typeof t!="function")for(l in d={},e)l=="ref"?a=e[l]:d[l]=e[l];var v={type:t,props:d,key:n,ref:a,__k:null,__:null,__b:0,__e:null,__c:null,constructor:tn,__v:--en,__i:-1,__u:0};return(i||r)&&(v.__source=i,v.__self=r),x.vnode&&x.vnode(v),v}function we({size:t=12}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",children:c("path",{d:"M4.5 3.2L12.8 8L4.5 12.8V3.2Z",fill:"currentColor"})})}function ot({size:t=14}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",children:c("path",{d:"M8 2.5V10.5M8 10.5L4.8 7.3M8 10.5L11.2 7.3M2.8 12.8H13.2",stroke:"currentColor","stroke-width":"1.75","stroke-linecap":"round","stroke-linejoin":"round"})})}function Mt({size:t=14}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",children:[c("circle",{cx:"8",cy:"8",r:"5.6",stroke:"currentColor","stroke-width":"1.6"}),c("path",{d:"M8 4.8V8.2L10.3 9.6",stroke:"currentColor","stroke-width":"1.6","stroke-linecap":"round","stroke-linejoin":"round"})]})}function G({size:t=14}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",children:c("path",{d:"M3.2 8.4L6.5 11.6L12.8 4.6",stroke:"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round"})})}function ft({size:t=13}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",children:c("path",{d:"M4.2 4.2L11.8 11.8M11.8 4.2L4.2 11.8",stroke:"currentColor","stroke-width":"1.75","stroke-linecap":"round"})})}function ke({size:t=14}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",children:c("path",{d:"M4 6.2L8 10.2L12 6.2",stroke:"currentColor","stroke-width":"1.75","stroke-linecap":"round","stroke-linejoin":"round"})})}function Se({size:t=13}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",children:c("path",{d:"M3 4.5H13M5.8 4.5V3.2C5.8 2.8 6.1 2.5 6.5 2.5H9.5C9.9 2.5 10.2 2.8 10.2 3.2V4.5M11.8 4.5L11.2 12.6C11.1 13.1 10.7 13.5 10.2 13.5H5.8C5.3 13.5 4.9 13.1 4.8 12.6L4.2 4.5",stroke:"currentColor","stroke-width":"1.5","stroke-linecap":"round","stroke-linejoin":"round"})})}function Ce({size:t=12}){return c("svg",{width:t,height:t,viewBox:"0 0 16 16",fill:"none","aria-hidden":"true",children:c("path",{d:"M8 2L13 4V8.2C13 11.2 10.9 13.4 8 14.2C5.1 13.4 3 11.2 3 8.2V4L8 2Z",stroke:"currentColor","stroke-width":"1.6","stroke-linejoin":"round"})})}function Pe({percent:t=0,ready:e=!1,saved:n=!1,queued:o=!1,size:i=26}){let a=(i-2.5)/2,l=2*Math.PI*a,d=Math.min(100,Math.max(0,t)),v=l*(1-d/100),u=n||e;return c("div",{class:`vb-ring ${u?"is-done":o?"is-queued":""}`,style:{width:`${i}px`,height:`${i}px`},children:[c("svg",{width:i,height:i,viewBox:`0 0 ${i} ${i}`,children:[c("circle",{class:"vb-ring-track",cx:i/2,cy:i/2,r:a,"stroke-width":2.5,fill:"none"}),c("circle",{class:"vb-ring-fill",cx:i/2,cy:i/2,r:a,"stroke-width":2.5,fill:"none","stroke-dasharray":l,"stroke-dashoffset":v,"stroke-linecap":"round"})]}),c("span",{class:"vb-ring-center",children:u?c(G,{size:12}):c("span",{class:"vb-ring-pct",children:d})})]})}function Me({session:t,filenameValue:e,onFilenameChange:n,onSave:o,onFastDownload:i,onCancelDownload:r,onOfflineSave:a,onQueueSave:l,onCancelQueue:d,editable:v=!0}){let u=J(null),_=t.bufferedRatio||0,h=Math.min(100,Math.round(_*100)),s=!!t.downloading,f=Math.min(100,Math.round((t.downloadRatio||0)*100)),w=!!(t.type==="direct"||t.ended||_>=.985||t.memoryCapped),y=!!(t.canFastDownload&&!t.memoryCapped),m=!!(t.queuedForSave&&!w&&!s),b=!!t.savedComplete,S=ye(t),k=xe(t),R=t.knownTotalBytes||t.totalBytes||0,C=t.downloadSpeedBps>0?` \xB7 ${dt(t.downloadSpeedBps)}/s`:"",M=()=>((u.current?u.current.value:e)||t.title||"").trim(),j=p=>{p&&p.stopPropagation(),o(t.id,{customFilename:M(),partial:!!(t.memoryCapped&&!t.ended&&_<.985)})},z=p=>{p&&p.stopPropagation(),s?r&&r(t.id):y&&i&&i(t.id,{customFilename:M()})},E=p=>{p&&p.stopPropagation(),a&&a(t.id,{customFilename:M(),canFast:y})},A=p=>{p&&p.stopPropagation(),m?d&&d(t.id):l&&l(t.id,{customFilename:M()})},D=p=>{p.stopPropagation(),p.key==="Enter"&&!t.drmProtected?w?j():y?z():E():p.key==="Escape"&&p.target.blur()},F=s?f:t.type==="direct"?100:h,g=s?`\u52A0\u901F\u4E0B\u8F7D ${f}%${C}`:t.memoryCapped?"\u5DF2\u8FBE\u5185\u5B58\u4E0A\u9650 \xB7 \u53EF\u4FDD\u5B58\u7247\u6BB5":t.type==="direct"?"\u76F4\u94FE\u5C31\u7EEA":w?"\u5DF2\u5B8C\u6574\u7F13\u5B58":m?`\u7F13\u51B2 ${h}% \xB7 \u5B8C\u540E\u81EA\u52A8\u5B58`:`\u7F13\u51B2 ${h}%`;return c("div",{class:`vb-card ${t.drmProtected?"is-drm":""}`,children:[v&&!t.drmProtected?c("div",{class:"vb-input-wrap",children:[c("input",{ref:u,class:"vb-name-input",type:"text","data-role":"filename-input","data-session-id":t.id,value:e,placeholder:"\u8F93\u5165\u4FDD\u5B58\u6587\u4EF6\u540D",onInput:p=>n(t.id,p.currentTarget.value),onKeyDown:D,onClick:p=>p.stopPropagation()}),c("span",{class:"vb-ext-badge",children:S})]}):c("div",{class:"vb-card-title",title:t.title||"",children:t.title||"\u672A\u547D\u540D\u89C6\u9891"}),c("div",{class:"vb-meta",children:[c("span",{class:"vb-tag",children:k}),R>0&&c("span",{class:"vb-tag",children:dt(R)}),t.duration>0&&c("span",{class:"vb-tag",children:me(t.duration)}),t.drmProtected&&c("span",{class:"vb-tag is-warn",children:[c(Ce,{size:11})," DRM \u53D7\u4FDD\u62A4 \xB7 \u8DF3\u8FC7"]}),!t.drmProtected&&t.memoryCapped&&c("span",{class:"vb-tag is-warn",children:"\u5DF2\u8FBE\u5185\u5B58\u4E0A\u9650"}),!t.drmProtected&&t.cacheHits>0&&c("span",{class:"vb-tag is-boost",children:["\u26A1 \u5DF2\u52A0\u901F\u64AD\u653E \xD7",t.cacheHits]}),!t.drmProtected&&b&&c("span",{class:"vb-tag is-ready",children:"\u5DF2\u4FDD\u5B58"})]}),!t.drmProtected&&c(N,{children:[c("div",{class:"vb-bar-track",children:c("div",{class:`vb-bar-fill ${s?"is-downloading":w||b?"is-done":m?"is-queued":""}`,style:{width:`${F}%`}})}),t.lastError&&c("div",{class:"vb-error",children:["\u4E0B\u8F7D\u672A\u6210\u529F\uFF1A",t.lastError]}),c("div",{class:"vb-card-foot",children:[c("span",{class:"vb-status",children:g}),c("div",{class:"vb-card-actions",children:w?c("button",{type:"button",class:`vb-primary-btn ${b?"is-saved":""}`,"data-action":"save-session","data-session-id":t.id,disabled:!!t.saving,onClick:j,children:[b?c(G,{size:13}):c(ot,{size:13}),c("span",{children:t.saving?"\u4FDD\u5B58\u4E2D...":b?"\u5DF2\u4FDD\u5B58 \xB7 \u518D\u5B58":"\u4FDD\u5B58\u5230\u672C\u5730"})]}):s?c("button",{type:"button",class:"vb-primary-btn is-downloading","data-action":"cancel-download","data-session-id":t.id,onClick:z,children:[c(ft,{size:12}),c("span",{children:"\u53D6\u6D88\u4E0B\u8F7D"})]}):y?c(N,{children:[c("button",{type:"button",class:"vb-ghost-btn","data-action":"offline-save","data-session-id":t.id,disabled:!!t.saving,title:"\u4EA4\u7ED9 Chrome \u540E\u53F0\u79BB\u7EBF\u4E0B\u8F7D\uFF0C\u53EF\u7ACB\u523B\u5173\u95ED\u5F53\u524D\u9875\u9762",onClick:E,children:c("span",{children:"\u79BB\u7EBF\u4FDD\u5B58"})}),c("button",{type:"button",class:"vb-primary-btn","data-action":"fast-download","data-session-id":t.id,disabled:!!t.saving,title:"\u7ACB\u523B\u5168\u901F\u62C9\u53D6\u5408\u5E76\u5E76\u4FDD\u5B58\uFF0C\u540C\u65F6\u7528\u672C\u5730\u5185\u5B58\u52A0\u901F\u5F53\u524D\u64AD\u653E",onClick:z,children:[c(ot,{size:13}),c("span",{children:"\u52A0\u901F\u4FDD\u5B58"})]})]}):c(N,{children:[c("button",{type:"button",class:`vb-ghost-btn ${m?"is-queued-ghost":""}`,"data-action":m?"cancel-queue":"queue-save","data-session-id":t.id,disabled:!!t.saving,title:"\u968F\u5F53\u524D\u9875\u9762\u89C2\u770B\u8FDB\u5EA6\u7F13\u5B58\uFF0C\u52A0\u8F7D\u5B8C\u81EA\u52A8\u4FDD\u5B58",onClick:A,children:[c(Mt,{size:12}),c("span",{children:m?"\u5DF2\u9884\u7EA6":"\u7F13\u5B58\u5B8C\u4FDD\u5B58"})]}),c("button",{type:"button",class:"vb-primary-btn","data-action":"offline-save","data-session-id":t.id,disabled:!!t.saving,title:"\u5728\u540E\u53F0\u9759\u97F3\u6807\u7B7E\u9875\u6258\u7BA1\u7F13\u5B58\u5E76\u4FDD\u5B58\uFF0C\u4F60\u53EF\u4EE5\u76F4\u63A5\u5173\u95ED\u5F53\u524D\u9875\u9762\uFF0C\u5B58\u5B8C\u81EA\u52A8\u5173\u95ED\u540E\u53F0\u9875",onClick:E,children:[c(ot,{size:13}),c("span",{children:"\u79BB\u7EBF\u4FDD\u5B58"})]})]})})]})]})]})}function Te({store:t,actions:e,onDragEnd:n}){let o=J(null),i=J({dragging:!1,moved:!1,justDragged:!1,startX:0,startY:0,startRight:20,startBottom:20});if(!t.shouldShowFloating.value)return null;let r=t.capturableSessions.value,a=t.primarySession.value;if(!a)return null;let l=t.expanded.value,d=t.toast.value,v=t.settings.value,u=a.bufferedRatio||0,_=Math.min(100,Math.round(u*100)),h=!!a.downloading,s=Math.min(100,Math.round((a.downloadRatio||0)*100)),f=!!(a.type==="direct"||a.ended||u>=.985||a.memoryCapped),w=!!(a.canFastDownload&&!a.memoryCapped),y=!!(a.queuedForSave&&!f&&!h),m=!!a.savedComplete,b=a.knownTotalBytes||a.totalBytes||0,S=b>0?dt(b):"\u76F4\u94FE\u89C6\u9891",k=(g,p={})=>{let T=t.sessions.value.find(V=>V.id===g),O=p.customFilename||(T?t.getEffectiveName(T):"\u89C6\u9891");e.onSave(g,p),t.showToast(p.partial?`\u5DF2\u5BFC\u51FA\u7247\u6BB5\uFF1A${O}`:`\u5DF2\u89E6\u53D1\u4FDD\u5B58\uFF1A${O}`)},R=(g,p={})=>{e.onFastDownload(g,p),t.showToast("\u6B63\u5728\u5168\u901F\u4E0B\u8F7D\u5E76\u52A0\u901F\u64AD\u653E\u7F13\u51B2...")},C=g=>{e.onCancelDownload(g),t.showToast("\u5DF2\u53D6\u6D88\u4E0B\u8F7D\uFF08\u5DF2\u4E0B\u6570\u636E\u7EE7\u7EED\u52A0\u901F\u64AD\u653E\uFF09")},M=(g,p={})=>{e.onOfflineSave(g,p),t.showToast(p.canFast?"\u5DF2\u63D0\u4EA4\u540E\u53F0\u79BB\u7EBF\u4E0B\u8F7D\uFF0C\u53EF\u968F\u65F6\u5173\u95ED\u9875\u9762":"\u5DF2\u5F00\u542F\u540E\u53F0\u9759\u97F3\u79BB\u7EBF\u4FDD\u5B58\uFF0C\u53EF\u5173\u95ED\u5F53\u524D\u9875")},j=(g,p={})=>{e.onQueueSave(g,p),t.showToast("\u5DF2\u9884\u7EA6\uFF1A\u7F13\u5B58\u5B8C\u5C06\u81EA\u52A8\u4FDD\u5B58\u5230\u672C\u5730")},z=g=>{e.onCancelQueue(g),t.showToast("\u5DF2\u53D6\u6D88\u9884\u7EA6\u4FDD\u5B58")},E=g=>{if(g.target.closest("button"))return;let p=o.current?.getRootNode()?.host;if(!p)return;let T=i.current;T.dragging=!0,T.moved=!1,T.startX=g.clientX,T.startY=g.clientY,T.startRight=parseInt(p.style.right||"20",10)||20,T.startBottom=parseInt(p.style.bottom||"20",10)||20;try{o.current.setPointerCapture(g.pointerId)}catch{}},A=g=>{let p=i.current;if(!p.dragging)return;let T=g.clientX-p.startX,O=g.clientY-p.startY;if((Math.abs(T)>4||Math.abs(O)>4)&&(p.moved=!0),!p.moved)return;let V=o.current?.getRootNode()?.host;if(!V)return;let Fe=Math.max(16,window.innerWidth-220),$e=Math.max(16,window.innerHeight-64),Ee=Math.min(Math.max(12,Math.round(p.startRight-T)),Fe),De=Math.min(Math.max(12,Math.round(p.startBottom-O)),$e);V.style.right=`${Ee}px`,V.style.bottom=`${De}px`},D=g=>{let p=i.current;if(p.dragging){p.dragging=!1;try{o.current?.releasePointerCapture(g.pointerId)}catch{}if(p.moved){let T=o.current?.getRootNode()?.host;if(T){let O=parseInt(T.style.right||"20",10)||20,V=parseInt(T.style.bottom||"20",10)||20;n({right:O,bottom:V})}p.justDragged=!0,setTimeout(()=>{p.justDragged=!1},90)}}},F=()=>{i.current.justDragged||t.toggleExpanded()};return c("div",{class:"vb-wrap",children:[d&&c("div",{class:"vb-toast",role:"status",children:[c(G,{size:13}),c("span",{children:d})]}),l&&c("div",{class:"vb-panel",role:"dialog","aria-label":"Video Browser",children:[c("div",{class:"vb-panel-header",children:[c("div",{class:"vb-brand",children:[c("span",{class:"vb-brand-icon",children:c(we,{size:11})}),c("span",{class:"vb-brand-title",children:"Video Browser"}),c("span",{class:"vb-count-badge",children:r.length})]}),c("div",{class:"vb-header-actions",children:[c("button",{type:"button",class:"vb-icon-btn",title:"\u6E05\u7A7A\u5F53\u524D\u9875\u8BB0\u5F55",onClick:g=>{g.stopPropagation(),t.clearDrafts(),e.onClear()},children:[c(Se,{size:13}),c("span",{children:"\u6E05\u7A7A"})]}),c("button",{type:"button",class:"vb-icon-btn",title:"\u6536\u8D77\u9762\u677F (Esc)",onClick:g=>{g.stopPropagation(),t.collapse()},children:c(ke,{size:14})})]})]}),c("div",{class:"vb-list",children:t.sessions.value.map(g=>c(Me,{session:g,filenameValue:t.getEffectiveName(g),onFilenameChange:(p,T)=>t.setDraftName(p,T),onSave:k,onFastDownload:R,onCancelDownload:C,onOfflineSave:M,onQueueSave:j,onCancelQueue:z,editable:!0},g.id))}),c("div",{class:"vb-panel-footer",children:[c("label",{class:"vb-switch-row",children:[c("input",{type:"checkbox",class:"vb-switch-input",checked:!!v.autoSave,onChange:g=>e.onToggleSetting("autoSave",g.currentTarget.checked)}),c("span",{class:"vb-switch-track"}),c("span",{children:"\u65B0\u89C6\u9891\u9ED8\u8BA4\u7F13\u5B58\u5B8C\u4FDD\u5B58"})]}),c("span",{class:"vb-foot-hint",children:"\u5355\u6E90\u96F6\u91CD\u590D \xB7 \u62D6\u62FD\u80F6\u56CA"})]})]}),c("div",{ref:o,class:`vb-pill ${l?"is-open":""}`,"data-action":"toggle-panel",onClick:F,onPointerDown:E,onPointerMove:A,onPointerUp:D,onPointerCancel:D,children:[c(Pe,{percent:h?s:a.type==="direct"?100:_,ready:f,saved:m,queued:y,size:28}),c("div",{class:"vb-pill-text",children:[c("span",{class:"vb-pill-main",children:h?`\u5168\u901F\u4E0B\u8F7D ${s}%`:m?"\u5DF2\u5B8C\u6574\u4FDD\u5B58":y?`\u5DF2\u9884\u7EA6 \xB7 \u7F13\u51B2 ${_}%`:f?"\u89C6\u9891\u5DF2\u5C31\u7EEA":`\u6B63\u5728\u7F13\u51B2 ${_}%`}),c("span",{class:"vb-pill-sub",children:a.cacheHits>0?`\u26A1 \u52A0\u901F \xD7${a.cacheHits} \xB7 ${S}`:r.length>1?`${S} \xB7 \u5171 ${r.length} \u4E2A`:S})]}),c("button",{type:"button",class:`vb-pill-dl ${h?"is-downloading":m?"is-saved":y?"is-queued":""}`,"data-action":"quick-save",disabled:!!a.saving,onClick:g=>{g.stopPropagation();let p=(t.draftNames.value[a.id]||"").trim()||void 0;h?C(a.id):f?k(a.id,{customFilename:p}):w?R(a.id,{customFilename:p}):M(a.id,{customFilename:p,canFast:!1})},children:[h?c(ft,{size:11}):f||w?m?c(G,{size:12}):c(ot,{size:12}):c(Mt,{size:12}),c("span",{children:a.saving?"\u4FDD\u5B58\u4E2D":h?"\u53D6\u6D88":f?m?"\u5DF2\u4FDD\u5B58":"\u4FDD\u5B58":w?"\u52A0\u901F\u4FDD\u5B58":"\u79BB\u7EBF\u4FDD\u5B58"})]}),c("button",{type:"button",class:"vb-pill-close",title:"\u672C\u6B21\u9690\u85CF\u60AC\u6D6E\u6761","aria-label":"\u9690\u85CF",onClick:g=>{g.stopPropagation(),t.dismiss()},children:c(ft,{size:12})})]})]})}var Be=`:host {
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
`;(function(){"use strict";if(window!==window.top||window.__VB_PANEL__)return;let e="video-browser-floating-root",n=ge(),o={onSave:()=>{},onFastDownload:()=>{},onOfflineSave:()=>{},onCancelDownload:()=>{},onQueueSave:()=>{},onCancelQueue:()=>{},onClear:()=>{},onToggleSetting:()=>{}},i=null,r=null;function a(_){let h=_&&typeof _.right=="number"?_.right:20,s=_&&typeof _.bottom=="number"?_.bottom:20,f=Math.max(16,window.innerWidth-220),w=Math.max(16,window.innerHeight-64);return{right:Math.min(Math.max(12,Math.round(h)),f),bottom:Math.min(Math.max(12,Math.round(s)),w)}}function l(){if(!i)return;let _=a(n.settings.value.panelPosition);i.style.right=`${_.right}px`,i.style.bottom=`${_.bottom}px`}function d(){if(i&&document.documentElement.contains(i)){l();return}if(!document.documentElement)return;i=document.createElement("div"),i.id=e;let _=i.attachShadow({mode:"open"}),h=document.createElement("style");h.textContent=Be,r=document.createElement("div"),_.appendChild(h),_.appendChild(r),document.documentElement.appendChild(i),l(),It(c(Te,{store:n,actions:{onSave:(s,f)=>o.onSave(s,f),onFastDownload:(s,f)=>o.onFastDownload(s,f),onOfflineSave:(s,f)=>o.onOfflineSave(s,f),onCancelDownload:s=>o.onCancelDownload(s),onQueueSave:(s,f)=>o.onQueueSave(s,f),onCancelQueue:s=>o.onCancelQueue(s),onClear:()=>o.onClear(),onToggleSetting:(s,f)=>o.onToggleSetting(s,f)},onDragEnd:s=>{n.setSettings({panelPosition:s}),o.onToggleSetting("panelPosition",s)}}),r)}function v(){r&&It(null,r),i&&i.parentNode&&i.parentNode.removeChild(i),i=null,r=null}H(()=>{n.shouldShowFloating.value?d():v()}),H(()=>{n.settings.value.panelPosition,l()});let u=()=>{n.setFullscreen(!!(document.fullscreenElement||document.webkitFullscreenElement))};document.addEventListener("fullscreenchange",u),document.addEventListener("webkitfullscreenchange",u),window.addEventListener("resize",l),window.addEventListener("keydown",_=>{_.key==="Escape"&&n.expanded.value&&n.collapse()}),window.__VB_PANEL__={configure(_){o={...o,..._}},update(_,h){Array.isArray(_)&&n.setSessions(_),h&&n.setSettings(h)},expand(){n.dismissed.value=!1,n.expanded.value=!0}}})();})();
