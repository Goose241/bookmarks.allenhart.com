window.BOOKMARKS_DATA = {
  quickGoogle: [
    { title: "Gmail", url: "https://gmail.com" },
    { title: "Voice", url: "https://voice.google.com/" },
    { title: "Messages", url: "https://messages.google.com/" },
    { title: "Calendar", url: "https://calendar.google.com" },
    { title: "Drive", url: "https://drive.google.com" },
    { title: "Contacts", url: "https://contacts.google.com" },
    { title: "YouTube", url: "https://youtube.com" },
    { title: "Sites", url: "https://sites.google.com/" },
    { title: "Papillion Weather", url: "https://www.wunderground.com/weather/us/ne/papillion" }
  ],

  sections: [
    {
      id: "home",
      label: "Home",
      icon: "🏠",
      groups: [
        {
          title: "Daily Links",
          accent: "cyan",
          items: [
            { id: "home-reddit", title: "Reddit", url: "https://www.reddit.com/" },
            { id: "home-facebook", title: "Facebook", url: "https://www.facebook.com/" },
            { id: "home-amazon", title: "Amazon", url: "https://amazon.com" },
            { id: "home-godaddy", title: "GoDaddy", url: "https://godaddy.com" }
          ]
        },
        {
          title: "Personal Web Projects",
          accent: "magenta",
          items: [
            { id: "proj-allenhart", title: "allenhart.com", url: "https://www.allenhart.com", tag: "Portfolio" },
            { id: "proj-bookmarks", title: "bookmarks.allenhart.com", url: "https://bookmarks.allenhart.com", tag: "This Site" },
            { id: "proj-tree", title: "Hart & Wolfe Family Tree", url: "https://tree.allenhart.com", tag: "Family" },
            { id: "proj-recipes", title: "Hart Family Kitchen (Cookbook)", url: "https://recipes.allenhart.com", tag: "Family" },
            { id: "proj-cwahm", title: "cwahm.com", url: "http://cwahm.com" }
          ]
        },
        {
          title: "Places to Eat",
          accent: "cyan",
          items: [
            { id: "eat-parkers", title: "Parker's Smokehouse", url: "https://www.parkerssmokehouse.com/" },
            { id: "eat-canteen", title: "Canteen Lunch in the Alley", url: "https://canteenottumwa.com/" },
            { id: "eat-gorats", title: "Gorat's Steak House", url: "https://goratsomaha.com/" },
            { id: "eat-calitacos", title: "Cali Taco & More", url: "https://calitacosandmore.com/" }
          ]
        },
        {
          title: "Projects & Random",
          accent: "magenta",
          items: [
            { id: "diy-brackets", title: "Heavy-Duty Shelf Brackets (Instructables)", url: "https://www.instructables.com/Heavy-Duty-Shelf-Brackets/", tag: "Project" },
            { id: "diy-yukon", title: "Yukon Tool Storage (Harbor Freight)", url: "https://www.harborfreight.com/tool-storage-organization/yukon-tool-storage.html", tag: "Project" },
            { id: "rand-webrcade", title: "webRcade", url: "https://www.webrcade.com/", tag: "Random" }
          ]
        }
      ]
    },

    {
      id: "gaming",
      label: "Gaming",
      icon: "🎮",
      groups: [
        {
          title: "Valheim",
          accent: "cyan",
          items: [
            { id: "gam-valheim-1", title: "Valheim World Map — Seed bB8CemH38L", url: "https://valheim-map.world/?seed=bB8CemH38L&offset=0%2C0&zoom=0.600&view=0&ver=0.148.6", tag: "v0.148.6" },
            { id: "gam-valheim-2", title: "Valheim World Map — Seed nlZ35HNxTr", url: "https://valheim-map.world/?seed=nlZ35HNxTr&offset=-4619%2C815&zoom=0.260&view=0&ver=0.202.14", tag: "v0.202.14" },
            { id: "gam-valheim-wiki", title: "Valheim Wiki", url: "https://valheim.fandom.com/wiki/Valheim_Wiki" }
          ]
        },
        {
          title: "Destiny",
          accent: "magenta",
          items: [
            { id: "gam-bungie", title: "Bungie.net", url: "https://bungie.net/" },
            { id: "gam-d2recipes", title: "Destiny Recipes — Vault Cleaner", url: "https://destinyrecipes.com/vault" },
            { id: "gam-d2check", title: "D2 Checkpoint", url: "https://d2checkpoint.com/" },
            { id: "gam-d2armor", title: "D2 Armor Picker", url: "https://d2armorpicker.com/" }
          ]
        },
        {
          title: "Ark",
          accent: "cyan",
          items: [
            { id: "gam-dododex", title: "Dododex", url: "https://www.dododex.com/" },
            { id: "gam-ark-ci", title: "Crystal Isles Wiki", url: "https://ark.fandom.com/wiki/Crystal_Isles" },
            { id: "gam-ark-dedi", title: "Dedicated Server Setup", url: "https://ark.fandom.com/wiki/Dedicated_server_setup" },
            { id: "gam-ark-lgsm", title: "LinuxGSM — ARK: Survival Evolved", url: "https://docs.linuxgsm.com/game-servers/ark-survival-evolved" },
            { id: "gam-ark-cfg", title: "ARK Server Configuration", url: "https://ark.fandom.com/wiki/Server_configuration" }
          ]
        },
        {
          title: "Other Games",
          accent: "magenta",
          items: [
            { id: "gam-enshrouded-mg", title: "Enshrouded Map — Embervale (MapGenie)", url: "https://mapgenie.io/enshrouded/maps/embervale" },
            { id: "gam-enshrouded-ign", title: "Enshrouded Maps (IGN)", url: "https://www.ign.com/games/enshrouded/maps" },
            { id: "gam-palpedia", title: "Palpedia", url: "https://www.palpedia.net/" },
            { id: "gam-palworld-mg", title: "Palworld Map — Palpagos Islands (MapGenie)", url: "https://mapgenie.io/palworld/maps/palpagos-islands" }
          ]
        }
      ]
    },

    {
      id: "servers",
      label: "Servers",
      icon: "🖥️",
      groups: [
        {
          title: "Remote & Hostnames",
          accent: "cyan",
          items: [
            { id: "srv-unifi", title: "UniFi Controller", url: "https://unifi.allenhart.com/", tag: "HTTPS", copy: "https://unifi.allenhart.com/" },
            { id: "srv-unraid", title: "Unraid (mDNS)", url: "http://unraid.local/", tag: "LAN", tagClass: "lan", copy: "http://unraid.local/" },
            { id: "srv-unraidfiles", title: "Unraid Files (cardio.local)", url: "http://unraidfiles.cardio.local/", tag: "LAN", tagClass: "lan", copy: "http://unraidfiles.cardio.local/" }
          ]
        },
        {
          title: "Local Network (LAN)",
          accent: "magenta",
          items: [
            { id: "lan-speedtest", title: "Speed Test", url: "http://test.cardio.local/", tag: "LAN", tagClass: "lan", copy: "http://test.cardio.local/" },
            { id: "lan-pihole", title: "Pi-hole Admin", url: "http://192.168.0.20/admin/", tag: "192.168.0.20", tagClass: "lan", copy: "192.168.0.20" },
            { id: "lan-unraidfiles-ip", title: "UNRAID Files Dashboard", url: "http://192.168.0.120/Dashboard", tag: "192.168.0.120", tagClass: "lan", copy: "192.168.0.120" },
            { id: "lan-unraid-ip", title: "UNRAID Dashboard", url: "http://192.168.0.204/Dashboard", tag: "192.168.0.204", tagClass: "lan", copy: "192.168.0.204" },
            { id: "lan-unifi-ip", title: "UniFi Local Controller", url: "https://192.168.0.2:8443", tag: "192.168.0.2:8443", tagClass: "lan", copy: "https://192.168.0.2:8443" }
          ]
        }
      ]
    },

    {
      id: "google",
      label: "Google",
      icon: "☁️",
      groups: [
        {
          title: "Google Workspace & Apps",
          accent: "cyan",
          items: [
            { id: "g-gmail", title: "Gmail", url: "https://gmail.com" },
            { id: "g-messages", title: "Google Messages", url: "https://messages.google.com/" },
            { id: "g-voice", title: "Google Voice", url: "https://voice.google.com/" },
            { id: "g-calendar", title: "Google Calendar", url: "https://calendar.google.com" },
            { id: "g-drive", title: "Google Drive", url: "https://drive.google.com" },
            { id: "g-contacts", title: "Google Contacts", url: "https://contacts.google.com" },
            { id: "g-youtube", title: "YouTube", url: "https://youtube.com" },
            { id: "g-sites", title: "Google Sites", url: "https://sites.google.com/" }
          ]
        }
      ]
    },

    {
      id: "work",
      label: "Work",
      icon: "💼",
      groups: [
        {
          title: "GDIT",
          accent: "cyan",
          items: [
            { id: "wk-gdit-apps", title: "GDIT MyApps", url: "https://myapps.gdit.com" },
            { id: "wk-gdit-outlook", title: "Outlook (Cloudflare Access)", url: "https://gdit.cloudflareaccess.com/browser/https://outlook.office365.us/" },
            { id: "wk-gdit-teams", title: "Teams (Cloudflare Access)", url: "https://gdit.cloudflareaccess.com/browser/https://gov.teams.microsoft.us/v2/" },
            { id: "wk-gdit-unanet", title: "GDIT Unanet", url: "https://gdit.unanet.biz/" }
          ],
          notes: [
            { label: "Username", value: "allen.hart@gdit.com", href: "mailto:allen.hart@gdit.com", copy: "allen.hart@gdit.com" },
            { label: "Help Desk", value: "1-833-663-4348", href: "tel:+18336634348", copy: "1-833-663-4348" }
          ],
          deprecated: [
            { id: "wk-gdit-dep1", title: "GDIT Connect", url: "https://connect.gdit.com", tag: "Deprecated", tagClass: "deprecated" },
            { id: "wk-gdit-dep2", title: "Outlook Office 365 US", url: "https://outlook.office365.us/", tag: "Deprecated", tagClass: "deprecated" },
            { id: "wk-gdit-dep3", title: "Gov Teams v2", url: "https://gov.teams.microsoft.us/v2", tag: "Deprecated", tagClass: "deprecated" }
          ]
        },
        {
          title: "STRAT",
          accent: "magenta",
          items: [
            { id: "wk-strat-teams", title: "DoD Teams", url: "https://dod.teams.microsoft.us/" },
            { id: "wk-strat-mail", title: "DoD Webmail", url: "https://webmail.apps.mil/" },
            { id: "wk-strat-ohome", title: "OHome (apps.mil)", url: "https://www.ohome.apps.mil/" },
            { id: "wk-strat-cac", title: "MilitaryCAC — DoD Certs", url: "https://militarycac.com/dodcerts.htm" }
          ],
          notes: [
            { label: "Horizon Client Server", value: "https://stratview.usstratcom.mil", copy: "https://stratview.usstratcom.mil" }
          ]
        },
        {
          title: "Platform One",
          accent: "cyan",
          items: [
            { id: "wk-p1-chat", title: "Mattermost Chat (IL4)", url: "https://chat.il4.dso.mil/login" },
            { id: "wk-p1-ib", title: "Iron Bank", url: "https://ironbank.dso.mil/" },
            { id: "wk-p1-repo", title: "Repo One", url: "https://repo1.dso.mil/" },
            { id: "wk-p1-reg", title: "Registry One", url: "https://registry1.dso.mil/" }
          ]
        },
        {
          title: "RBS & Utilities",
          accent: "magenta",
          items: [
            { id: "wk-rbs", title: "RBG Remote Access", url: "https://74.126.63.189/", tag: "RBS", copy: "https://74.126.63.189/" },
            { id: "wk-safe", title: "DoD SAFE", url: "https://safe.apps.mil/verify.php#", tag: "File Transfer" }
          ]
        },
        {
          title: "Apogee",
          accent: "cyan",
          items: [
            { id: "wk-apo-outlook", title: "Outlook Office 365 US", url: "https://outlook.office365.us/" },
            { id: "wk-apo-deltek", title: "Deltek (Apogee)", url: "http://deltek.apogeeusa.com/" },
            { id: "wk-apo-cp", title: "Deltek Costpoint GCC", url: "https://cp-apogee.prd.mydeltekgcc.com/CPWeb/masterPage.htm#A0", tag: "System: APOGEE" },
            { id: "wk-apo-setris", title: "SETRIS NE", url: "https://setris-ne.gdit.com/" },
            { id: "wk-apo-ulti", title: "UltiPro", url: "http://apogeeusa.ultipro.com/" },
            { id: "wk-apo-trp", title: "T. Rowe Price Retirement", url: "https://www.troweprice.com/workplace/en/participant/home.html#Savings.RetirementProgress" }
          ],
          notes: [
            { label: "Username / User ID", value: "allen.hart@apogeeusa.com", href: "mailto:allen.hart@apogeeusa.com", copy: "allen.hart@apogeeusa.com" },
            { label: "Costpoint System", value: "APOGEE", copy: "APOGEE" },
            { label: "IT Support", value: "IT@apogeeusa.com · 719-988-2748", href: "mailto:IT@apogeeusa.com", copy: "IT@apogeeusa.com" },
            { label: "HR Email", value: "HR@apogeeusa.com", href: "mailto:HR@apogeeusa.com", copy: "HR@apogeeusa.com" },
            { label: "FSO (Tony Briggs)", value: "tony.briggs@apogeeusa.com · (719) 418-49544", href: "mailto:tony.briggs@apogeeusa.com", copy: "tony.briggs@apogeeusa.com" }
          ]
        },
        {
          title: "ITCC (Peraton / Perspecta)",
          accent: "magenta",
          items: [
            { id: "wk-itcc-sso", title: "Peraton SSO", url: "https://sso.peraton.com/" },
            { id: "wk-itcc-pwd", title: "Perspecta Password Reset (Username = Employee Id)", url: "https://passwordreset.perspecta.com/" }
          ],
          notes: [
            { label: "Employee Id", value: "N1002563", copy: "N1002563" },
            { label: "Username", value: "allen.hart@perspecta.com", copy: "allen.hart@perspecta.com" },
            { label: "E-Mail", value: "allen.hart@mail.peraton.com", href: "mailto:allen.hart@mail.peraton.com", copy: "allen.hart@mail.peraton.com" }
          ]
        },
        {
          title: "Dinohead",
          accent: "cyan",
          items: [
            { id: "wk-dino-gusto", title: "Gusto", url: "https://app.gusto.com/" },
            { id: "wk-dino-guideline", title: "Guideline 401(k)", url: "https://my.guideline.com/" },
            { id: "wk-dino-loan", title: "Guideline 401(k) Loan Dashboard", url: "https://my.guideline.com/participant/dashboard/loans", tag: "401k Loan" },
            { id: "wk-dino-procas", title: "PROCAS Accounting", url: "https://accounting.procas.com/ProcasACT" },
            { id: "wk-dino-tsheets", title: "TSheets (Intuit)", url: "https://tsheets.intuit.com/" },
            { id: "wk-dino-amex", title: "American Express", url: "https://www.americanexpress.com/" },
            { id: "wk-dino-site", title: "Dinohead.com", url: "https://www.dinohead.com/" }
          ]
        }
      ]
    }
  ],

  termsHtml: `
    <p><strong>Last updated:</strong> April 23, 2021</p>
    <p>Please read these terms and conditions carefully before using Our Service.</p>
    <h1>Interpretation and Definitions</h1>
    <h2>Interpretation</h2>
    <p>The words of which the initial letter is capitalized have meanings defined under the following conditions. The following definitions shall have the same meaning regardless of whether they appear in singular or in plural.</p>
    <h2>Definitions</h2>
    <p>For the purposes of these Terms and Conditions:</p>
    <ul>
      <li><p><strong>Affiliate</strong> means an entity that controls, is controlled by or is under common control with a party, where &quot;control&quot; means ownership of 50% or more of the shares, equity interest or other securities entitled to vote for election of directors or other managing authority.</p></li>
      <li><p><strong>Country</strong> refers to: Nebraska, United States</p></li>
      <li><p><strong>Company</strong> (referred to as either &quot;the Company&quot;, &quot;We&quot;, &quot;Us&quot; or &quot;Our&quot; in this Agreement) refers to bookmarks.allenhart.com.</p></li>
      <li><p><strong>Device</strong> means any device that can access the Service such as a computer, a cellphone or a digital tablet.</p></li>
      <li><p><strong>Service</strong> refers to the Website.</p></li>
      <li><p><strong>Terms and Conditions</strong> (also referred as &quot;Terms&quot;) mean these Terms and Conditions that form the entire agreement between You and the Company regarding the use of the Service. This Terms and Conditions agreement has been created with the help of the <a href="https://www.termsfeed.com/terms-conditions-generator/" target="_blank" rel="noopener">Terms and Conditions Generator</a>.</p></li>
      <li><p><strong>Third-party Social Media Service</strong> means any services or content (including data, information, products or services) provided by a third-party that may be displayed, included or made available by the Service.</p></li>
      <li><p><strong>Website</strong> refers to bookmarks.allenhart.com, accessible from <a href="https://bookmarks.allenhart.com" rel="external nofollow noopener" target="_blank">https://bookmarks.allenhart.com</a></p></li>
      <li><p><strong>You</strong> means the individual accessing or using the Service, or the company, or other legal entity on behalf of which such individual is accessing or using the Service, as applicable.</p></li>
    </ul>
    <h1>Acknowledgment</h1>
    <p>These are the Terms and Conditions governing the use of this Service and the agreement that operates between You and the Company. These Terms and Conditions set out the rights and obligations of all users regarding the use of the Service.</p>
    <p>Your access to and use of the Service is conditioned on Your acceptance of and compliance with these Terms and Conditions. These Terms and Conditions apply to all visitors, users and others who access or use the Service.</p>
    <p>By accessing or using the Service You agree to be bound by these Terms and Conditions. If You disagree with any part of these Terms and Conditions then You may not access the Service.</p>
    <p>You represent that you are over the age of 18. The Company does not permit those under 18 to use the Service.</p>
    <p>Your access to and use of the Service is also conditioned on Your acceptance of and compliance with the Privacy Policy of the Company. Our Privacy Policy describes Our policies and procedures on the collection, use and disclosure of Your personal information when You use the Application or the Website and tells You about Your privacy rights and how the law protects You. Please read Our Privacy Policy carefully before using Our Service.</p>
    <h1>Links to Other Websites</h1>
    <p>Our Service may contain links to third-party web sites or services that are not owned or controlled by the Company.</p>
    <p>The Company has no control over, and assumes no responsibility for, the content, privacy policies, or practices of any third party web sites or services. You further acknowledge and agree that the Company shall not be responsible or liable, directly or indirectly, for any damage or loss caused or alleged to be caused by or in connection with the use of or reliance on any such content, goods or services available on or through any such web sites or services.</p>
    <p>We strongly advise You to read the terms and conditions and privacy policies of any third-party web sites or services that You visit.</p>
    <h1>Termination</h1>
    <p>We may terminate or suspend Your access immediately, without prior notice or liability, for any reason whatsoever, including without limitation if You breach these Terms and Conditions.</p>
    <p>Upon termination, Your right to use the Service will cease immediately.</p>
    <h1>Limitation of Liability</h1>
    <p>Notwithstanding any damages that You might incur, the entire liability of the Company and any of its suppliers under any provision of this Terms and Your exclusive remedy for all of the foregoing shall be limited to the amount actually paid by You through the Service or 100 USD if You haven't purchased anything through the Service.</p>
    <p>To the maximum extent permitted by applicable law, in no event shall the Company or its suppliers be liable for any special, incidental, indirect, or consequential damages whatsoever (including, but not limited to, damages for loss of profits, loss of data or other information, for business interruption, for personal injury, loss of privacy arising out of or in any way related to the use of or inability to use the Service, third-party software and/or third-party hardware used with the Service, or otherwise in connection with any provision of this Terms), even if the Company or any supplier has been advised of the possibility of such damages and even if the remedy fails of its essential purpose.</p>
    <p>Some states do not allow the exclusion of implied warranties or limitation of liability for incidental or consequential damages, which means that some of the above limitations may not apply. In these states, each party's liability will be limited to the greatest extent permitted by law.</p>
    <h1>&quot;AS IS&quot; and &quot;AS AVAILABLE&quot; Disclaimer</h1>
    <p>The Service is provided to You &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; and with all faults and defects without warranty of any kind. To the maximum extent permitted under applicable law, the Company, on its own behalf and on behalf of its Affiliates and its and their respective licensors and service providers, expressly disclaims all warranties, whether express, implied, statutory or otherwise, with respect to the Service, including all implied warranties of merchantability, fitness for a particular purpose, title and non-infringement, and warranties that may arise out of course of dealing, course of performance, usage or trade practice. Without limitation to the foregoing, the Company provides no warranty or undertaking, and makes no representation of any kind that the Service will meet Your requirements, achieve any intended results, be compatible or work with any other software, applications, systems or services, operate without interruption, meet any performance or reliability standards or be error free or that any errors or defects can or will be corrected.</p>
    <p>Without limiting the foregoing, neither the Company nor any of the company's provider makes any representation or warranty of any kind, express or implied: (i) as to the operation or availability of the Service, or the information, content, and materials or products included thereon; (ii) that the Service will be uninterrupted or error-free; (iii) as to the accuracy, reliability, or currency of any information or content provided through the Service; or (iv) that the Service, its servers, the content, or e-mails sent from or on behalf of the Company are free of viruses, scripts, trojan horses, worms, malware, timebombs or other harmful components.</p>
    <p>Some jurisdictions do not allow the exclusion of certain types of warranties or limitations on applicable statutory rights of a consumer, so some or all of the above exclusions and limitations may not apply to You. But in such a case the exclusions and limitations set forth in this section shall be applied to the greatest extent enforceable under applicable law.</p>
    <h1>Governing Law</h1>
    <p>The laws of the Country, excluding its conflicts of law rules, shall govern this Terms and Your use of the Service. Your use of the Application may also be subject to other local, state, national, or international laws.</p>
    <h1>Disputes Resolution</h1>
    <p>If You have any concern or dispute about the Service, You agree to first try to resolve the dispute informally by contacting the Company.</p>
    <h1>For European Union (EU) Users</h1>
    <p>If You are a European Union consumer, you will benefit from any mandatory provisions of the law of the country in which you are resident in.</p>
    <h1>United States Legal Compliance</h1>
    <p>You represent and warrant that (i) You are not located in a country that is subject to the United States government embargo, or that has been designated by the United States government as a &quot;terrorist supporting&quot; country, and (ii) You are not listed on any United States government list of prohibited or restricted parties.</p>
    <h1>Severability and Waiver</h1>
    <h2>Severability</h2>
    <p>If any provision of these Terms is held to be unenforceable or invalid, such provision will be changed and interpreted to accomplish the objectives of such provision to the greatest extent possible under applicable law and the remaining provisions will continue in full force and effect.</p>
    <h2>Waiver</h2>
    <p>Except as provided herein, the failure to exercise a right or to require performance of an obligation under this Terms shall not effect a party's ability to exercise such right or require such performance at any time thereafter nor shall be the waiver of a breach constitute a waiver of any subsequent breach.</p>
    <h1>Translation Interpretation</h1>
    <p>These Terms and Conditions may have been translated if We have made them available to You on our Service. You agree that the original English text shall prevail in the case of a dispute.</p>
    <h1>Changes to These Terms and Conditions</h1>
    <p>We reserve the right, at Our sole discretion, to modify or replace these Terms at any time. If a revision is material We will make reasonable efforts to provide at least 30 days' notice prior to any new terms taking effect. What constitutes a material change will be determined at Our sole discretion.</p>
    <p>By continuing to access or use Our Service after those revisions become effective, You agree to be bound by the revised terms. If You do not agree to the new terms, in whole or in part, please stop using the website and the Service.</p>
    <h1>Contact Us</h1>
    <p>If you have any questions about these Terms and Conditions, You can contact us:</p>
    <ul>
      <li>By visiting this page on our website: <a href="https://www.youtube.com/watch?v=dQw4w9WgXcQ" rel="external nofollow noopener" target="_blank">https://www.youtube.com/watch?v=dQw4w9WgXcQ</a></li>
    </ul>
  `
};
