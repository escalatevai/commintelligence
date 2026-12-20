// LinkedIn watchlist terms also match link destinations and platform chatter.
// Only explicit company news belongs in LinkedIn's coverage totals.
const companyEvent = /\bLinkedIn(?:['?]s)?\s+(?:lay(?:s|ing)? off|laid off|layoffs?|job cuts?|cut(?:ting)? jobs|restructur(?:e|d|ed|ing)|acquir(?:e|d|es|ing)|merg(?:e|d|er)|lawsuit|antitrust|revenue|earnings|CEO|chief executive|Ryan Roslansky|workforce|employees?|staff|hiring freeze|executive team|launch(?:es|ed)?|roll(?:s|ed)? out|introduc(?:es|ed)|shut(?:s|ting)? down|closed?)\b|\bLinkedIn\b.{0,15}\b(?:has|is|will|plans to|announces?|reports?|acquires?|launches?|cuts?)\s+(?:laid off|lay(?:s|ing)? off|layoffs?|job cuts?|restructur(?:e|d|ed|ing)|acquir(?:e|d|es|ing)|merg(?:e|d|er)|revenue|earnings|new|a lawsuit|an antitrust)\b|\b(?:lay(?:s|ing)? off|laid off|layoffs?|job cuts?|restructur(?:e|d|ed|ing)|lawsuit|antitrust case|revenue|earnings)\b.{0,20}\b(?:at|by|for|against|of)\s+LinkedIn\b|\bLinkedIn\s+(?:employees?|staff|workforce)\b.{0,25}\b(?:laid off|lay(?:s|ing)? off|job cuts?|hiring freeze)\b|\b(?:acquir(?:e|ed|es|ing)|merg(?:e|ed|er))\b.{0,30}\bLinkedIn\b/i
const platformSignal = /\b(?:post(?:ing|ed)?|share(?:d|s)?|job(?:s)?|connect(?:ed|ing)?|network(?:ing)?|profile|account|feed)\b[^.!?]{0,40}\bon LinkedIn\b|\b(?:using|use)\s+LinkedIn\b|\bLinkedIn\s+(?:profile|post|posts|feed|connection|connections|job search|algorithm|ads|advertising|recruiter|recruiting|learning|influencer)\b/i
const bareLink = /^(?:(?:https?:\/\/)?(?:www\.)?linkedin\.com\/(?:pulse|posts|company|in|jobs|feed)\/\S+|(?:https?:\/\/)?linkedin\.com)$/i;

export function classifyLinkedInPost(text = '') {
    const value = String(text).trim();
    const body = value.replace(/https?:\/\/\S+/gi, ' ').replace(/\s+/g, ' ').trim();
    if (!body || bareLink.test(value) || /^(?:www\.)?linkedin\.com\/(?:pulse|posts|company|in|jobs|feed)\/\S+$/i.test(value)) return 'link_only';
    if (platformSignal.test(body)) return 'platform';
    if (companyEvent.test(body)) return 'company';
    return 'incidental';
}
