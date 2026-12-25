import { logo } from '../../shared/brand'
import { useEffect } from 'react'
import { Monitor, Smartphone } from 'lucide-react'

export default function Editor() {
  useEffect(() => {
    void import('./studio').catch((e) => {
      const notice = document.getElementById('cNotice')!
      notice.hidden = false
      console.error(e)
      notice.textContent = e.message
    })
  }, [])
  return (
    <>
      <header className="cmsBar">
        <a className="cmsLogo" href="/admin.html">
          <img src={logo} alt="" />
          BIMKETHA
        </a>
        <strong>Website editor</strong>
        <span id="cStatus" role="status" />
        <a className="shopOpen" target="_blank" rel="noopener" href="/">
          Open shop
        </a>
        <button
          type="button"
          data-act="publish"
          className="cPublish"
          disabled
          title="Saves only in this browser"
        >
          Publish changes
        </button>
      </header>
      <div id="cNotice" role="status" hidden />
      <div className="cmsBody">
        <nav id="cNav" aria-label="Editor sections" />
        <section className="controlBox">
          <div className="cHeading">
            <h2 id="tabname" />
            <button data-act="discard" className="cLink">
              Reset draft
            </button>
          </div>
          <div id="cFields" />
        </section>
        <section className="cPreview">
          <div className="cTools">
            <b>Live preview</b>
            <div className="sizes">
              <button data-act="desktop" className="sel">
                <Monitor />
                Desktop
              </button>
              <button data-act="phone">
                <Smartphone />
                Mobile
              </button>
            </div>
            <button data-act="theme" className="cMode">
              Dark
            </button>
            <button data-act="refresh" className="cLink">
              Refresh
            </button>
          </div>
          <div id="cCanvas">
            <div id="cDevice">
              <iframe title="Customer preview" id="custView" />
            </div>
          </div>
          <div className="cFoot">
            <span id="cVersion" />
            <span>Published in this browser only</span>
          </div>
        </section>
      </div>
      <button id="cPhoneView" data-act="mobilepreview">
        Preview
      </button>
      <dialog id="cDialog" aria-labelledby="cDTitle">
        <h2 id="cDTitle" />
        <p id="cDText" />
        <div className="cCommands">
          <button data-act="cancel">Cancel</button>
          <button className="cPublish" id="cConfirm">
            Confirm
          </button>
        </div>
      </dialog>
    </>
  )
}
