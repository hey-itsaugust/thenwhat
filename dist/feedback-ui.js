// Feedback is an explicit submission, never sent on typing, navigation or hover.
export function feedbackHtml(){
 return '<p class="feedback-intro">A little feedback helps make thenwhat. better.</p><form id="visitor-feedback"><fieldset><legend>Did you find what you needed?</legend><div class="feedback-choices"><label><input type="radio" name="answer" value="yes" required><span>Yes</span></label><label><input type="radio" name="answer" value="partly"><span>Partly</span></label><label><input type="radio" name="answer" value="no"><span>No</span></label></div></fieldset><label class="feedback-label" for="feedback-comment">What could we improve? <span>(optional)</span></label><textarea id="feedback-comment" name="comment" rows="3" maxlength="300" placeholder="Anything missing or confusing?"></textarea><p class="feedback-note">No email or account required. Please leave out personal details. Only the project owner can read submissions.</p><button type="submit" class="dash-button primary">Send feedback</button><p class="feedback-status" role="status" aria-live="polite"></p></form>';
}
export async function submitFeedback(answer,comment,{fetcher=fetch}={}){
 if(!['yes','partly','no'].includes(answer)||typeof comment!=='string'||comment.length>300)return {ok:false,message:'Please select an answer and keep the note under 300 characters.'};
 try{
  const r=await fetcher('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',body:JSON.stringify({answer,comment:comment.trim()})});
  if(r.status===201)return {ok:true,message:'Thank you. Your feedback was received.'};
  if(r.status===429)return {ok:false,message:'We’re receiving a lot of feedback right now. Please try later.'};
  return {ok:false,message:'Feedback couldn’t be confirmed. Please try again later.'};
 }catch{return {ok:false,message:'Feedback couldn’t be confirmed. Please check your connection and try later.'};}
}
