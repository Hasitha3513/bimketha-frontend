import {useState} from 'react'
import { demoCode, enter } from '../account/profiles.ts'
export type LoginProps={title:string,reason:string,lang:number,complete:()=>Promise<void>,cancel:()=>void}
export function SignIn({title,reason,lang,complete,cancel}:LoginProps){
  const t=(en:string,si:string,ta:string)=>[en,si,ta][lang]
  const [email,emailChanged]=useState('shopper@example.test'),[name,rename]=useState('')
  const [mode,change]=useState('start'),[code,input]=useState(''),[method,select]=useState('Email')
  const [mobile, setMobile] = useState('0000000001')
  const [warning,show]=useState(''),[busy,pending]=useState(false)
  function step(value:string){change(value);input('');show('')}
  function back(){
    rename('')
    emailChanged('shopper@example.test')
    step('start')
  }
  async function connect(using:string,address=email){
    if(busy)return
    select(using);emailChanged(address)
    pending(true)
    try{
      if(!enter(address,name,using,(mode==='factor'||mode==='recover')?code:'')){
        if(mode==='factor'||mode==='recover')show(t('Check the code','කේතය පරීක්ෂා කරන්න','குறியீட்டை சரிபார்க்கவும்'))
        else step('factor')
        return
      }
      await complete()
    }catch(e){show(e instanceof Error?e.message:'Check your details.')}
    finally{pending(false)}
  }
  const confirm=t('Continue','ඉදිරියට','தொடரவும்')
  const otp=t('Use a code','කේතයක් භාවිත කරන්න','குறியீட்டைப் பயன்படுத்து')
  return <>
    <h2 id="mHeading">{title}</h2><p id="mWhy">{reason}</p>
    <small>{t('Browser simulation only. Use fictional details. No messages or provider requests are sent.','මෙය අත්හදා බැලීමක් පමණයි. සැබෑ තොරතුරු ඇතුළත් නොකරන්න.','இது சோதனை மட்டுமே. உண்மைத் தகவல்களை உள்ளிட வேண்டாம்.')}</small>
    {mode==='start'?<>
      <button className="primary mEnter" disabled={busy} onClick={()=>connect('Local','shopper@example.test')}>{t('Use demo account','ආදර්ශ ගිණුම භාවිත කරන්න','மாதிரி கணக்கைப் பயன்படுத்து')}</button>
      <div className="aRow">{['Google','Facebook'].map(x=><button className="aSocial" key={x} disabled={busy} onClick={()=>connect(x,x.toLowerCase()+'@example.test')}>{x} · Demo</button>)}</div>
      <div className="aRow"><button className="aSocial" onClick={()=>step('email')}>{t('Email','ඊමේල්','மின்னஞ்சல்')}</button><button className="aSocial" onClick={()=>step('otp')}>{otp}</button></div>
      <div className="aRow"><button onClick={()=>step('register')}>{t('Create account','ලියාපදිංචිය','பதிவு செய்')}</button><button onClick={()=>step('reset')}>{t('Forgot password?','මුරපදය අමතකද?','கடவுச்சொல் மறந்ததா?')}</button></div>
      <button onClick={()=>step('recover')}>{t('Recover with a backup code','උපස්ථ කේතයෙන් ගිණුම ලබාගන්න','மாற்றுக் குறியீட்டால் கணக்கை மீட்கவும்')}</button>
    </>:<form className="aForm" onSubmit={e=>{
      e.preventDefault()
      if(mode==='recover')return void connect('Recovery')
      if(mode==='factor')return void connect(method)
      if(mode==='password'){step('email');return}
      if(mode==='check'||mode==='mobile-code'||mode==='reset-code'){
        if(code!==demoCode)return show(t('Check the demo code.','ආදර්ශ කේතය පරීක්ෂා කරන්න.','மாதிரிக் குறியீட்டைச் சரிபார்க்கவும்.'))
        if(mode==='reset-code')return step('password')
        if(mode==='mobile-code')return void connect('Mobile OTP',mobile+'@mobile.example.test')
        return void connect('OTP')
      }
      step(mode==='reset'?'reset-code':mode==='otp'?'mobile-code':'check')
    }}>
      {mode==='register'&&<label>{t('Name','නම','பெயர்')}<input required maxLength={80} value={name} onChange={e=>rename(e.target.value)}/></label>}
      {mode==='otp'?<label>
        {t('Demo mobile number','ආදර්ශ ජංගම අංකය','மாதிரி கைபேசி எண்')} · 0000000001
        <input required inputMode="numeric" autoComplete="off" pattern="0000[0-9]{6}" maxLength={10}
          value={mobile} onChange={e=>setMobile(e.target.value)} />
        <small>{t('Use 0000 and six fictional digits.','0000 සමඟ ආදර්ශ ඉලක්කම් හයක් යොදන්න.','0000 உடன் ஆறு மாதிரி இலக்கங்களைப் பயன்படுத்தவும்.')}</small>
      </label>:['check','mobile-code','factor','reset-code'].includes(mode)?<label>{mode==='factor'?'2FA':'OTP'} · {demoCode}<input required autoComplete="off" value={code} onChange={e=>input(e.target.value)}/></label>:
      mode==='password'?<p>{t('Reset simulated. No password is saved. Continue with an email code.','මුරපද වෙනස් කිරීම අත්හදා බැලුවා. කේතයක් භාවිත කරන්න.','மீட்டமைப்பு சோதனை முடிந்தது. மின்னஞ்சல் குறியீட்டைப் பயன்படுத்தவும்.')}</p>:
      <label>{t('Demo email','ආදර්ශ ඊමේල්','மாதிரி மின்னஞ்சல்')}<input type="email" required maxLength={128} value={email} onChange={e=>emailChanged(e.target.value)}/></label>}
      {mode==='recover'&&<label>{t('Single-use demo backup code','එක් වරක් භාවිත කළ හැකි ආදර්ශ උපස්ථ කේතය','ஒருமுறை பயன்படுத்தும் மாதிரி மாற்றுக் குறியீடு')}<input required autoComplete="off" value={code} onChange={e=>input(e.target.value)}/></label>}
      <button className="primary" disabled={busy}>{confirm}</button>
      <button type="button" onClick={back}>{t('Back','ආපසු','திரும்பு')}</button>
    </form>}
    {warning&&<p role="alert">{warning}</p>}
    <button className="mLater" onClick={cancel}>{t('Continue as guest','ආගන්තුකයෙකු ලෙස ඉදිරියට යන්න','விருந்தினராகத் தொடரவும்')}</button>
  </>
}
