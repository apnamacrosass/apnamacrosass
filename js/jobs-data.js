// Company careers directory. Each line: Name|official domain|field|country (ISO code).
// These are real companies and their official websites. We do not list job openings ourselves:
// visitors open the company's own site or a live job search to see what is open today.
export const FIELDS = {
  ai: 'AI & machine learning', sw: 'Software & internet', semi: 'Chips & semiconductors', elec: 'Electronics & devices',
  auto: 'Automation & robotics', des: 'Design, 3D & creative', cloud: 'Cloud, data centers & networking', its: 'IT services',
  ev: 'Automotive & EV', energy: 'Energy & cleantech', aero: 'Aerospace & space', sec: 'Cybersecurity', fin: 'Fintech & payments', tel: 'Telecom'
};
export const COUNTRIES = {
  US: 'USA', IN: 'India', GB: 'UK', DE: 'Germany', FR: 'France', JP: 'Japan', CN: 'China', KR: 'South Korea', TW: 'Taiwan', NL: 'Netherlands',
  CH: 'Switzerland', CA: 'Canada', IL: 'Israel', SE: 'Sweden', DK: 'Denmark', AU: 'Australia', SG: 'Singapore', IE: 'Ireland', IT: 'Italy',
  ES: 'Spain', FI: 'Finland', NO: 'Norway', CZ: 'Czechia', BR: 'Brazil', AR: 'Argentina', LU: 'Luxembourg', LT: 'Lithuania', HU: 'Hungary',
  NZ: 'New Zealand', RO: 'Romania', SK: 'Slovakia'
};
const RAW = `
OpenAI|openai.com|ai|US
Anthropic|anthropic.com|ai|US
Google DeepMind|deepmind.google|ai|GB
Mistral AI|mistral.ai|ai|FR
Cohere|cohere.com|ai|CA
Hugging Face|huggingface.co|ai|US
Stability AI|stability.ai|ai|GB
Perplexity|perplexity.ai|ai|US
Scale AI|scale.com|ai|US
Databricks|databricks.com|ai|US
Runway|runwayml.com|ai|US
ElevenLabs|elevenlabs.io|ai|US
Midjourney|midjourney.com|ai|US
Character.AI|character.ai|ai|US
xAI|x.ai|ai|US
AI21 Labs|ai21.com|ai|IL
Glean|glean.com|ai|US
Harvey|harvey.ai|ai|US
Synthesia|synthesia.io|ai|GB
DataRobot|datarobot.com|ai|US
H2O.ai|h2o.ai|ai|US
C3 AI|c3.ai|ai|US
Weights & Biases|wandb.ai|ai|US
Pinecone|pinecone.io|ai|US
Weaviate|weaviate.io|ai|NL
LangChain|langchain.com|ai|US
Replit|replit.com|ai|US
Cursor (Anysphere)|cursor.com|ai|US
Sarvam AI|sarvam.ai|ai|IN
Krutrim|olakrutrim.com|ai|IN
Fractal Analytics|fractal.ai|ai|IN
Uniphore|uniphore.com|ai|US
Haptik|haptik.ai|ai|IN
Yellow.ai|yellow.ai|ai|US
Observe.AI|observe.ai|ai|US
Together AI|together.ai|ai|US
Groq|groq.com|ai|US
Cerebras|cerebras.ai|ai|US
SambaNova|sambanova.ai|ai|US
Lightmatter|lightmatter.co|ai|US
Figure AI|figure.ai|ai|US
Writer|writer.com|ai|US
Jasper|jasper.ai|ai|US
Descript|descript.com|ai|US
Luma AI|lumalabs.ai|ai|US
Pika|pika.art|ai|US
Meshy|meshy.ai|ai|US
Aleph Alpha|aleph-alpha.com|ai|DE
DeepL|deepl.com|ai|DE
SenseTime|sensetime.com|ai|CN
iFlytek|iflytek.com|ai|CN
Preferred Networks|preferred.jp|ai|JP
Sakana AI|sakana.ai|ai|JP
Graphcore|graphcore.ai|ai|GB
Wayve|wayve.ai|ai|GB
Faculty|faculty.ai|ai|GB
Microsoft|microsoft.com|sw|US
Google|google.com|sw|US
Meta|meta.com|sw|US
Amazon|amazon.com|sw|US
Netflix|netflix.com|sw|US
Salesforce|salesforce.com|sw|US
Oracle|oracle.com|sw|US
SAP|sap.com|sw|DE
ServiceNow|servicenow.com|sw|US
Workday|workday.com|sw|US
Atlassian|atlassian.com|sw|AU
Shopify|shopify.com|sw|CA
Spotify|spotify.com|sw|SE
Uber|uber.com|sw|US
Airbnb|airbnb.com|sw|US
Snowflake|snowflake.com|sw|US
MongoDB|mongodb.com|sw|US
Elastic|elastic.co|sw|US
Datadog|datadoghq.com|sw|US
GitLab|gitlab.com|sw|US
GitHub|github.com|sw|US
JetBrains|jetbrains.com|sw|CZ
HashiCorp|hashicorp.com|sw|US
Twilio|twilio.com|sw|US
Zoom|zoom.com|sw|US
Slack|slack.com|sw|US
Dropbox|dropbox.com|sw|US
Box|box.com|sw|US
DocuSign|docusign.com|sw|US
HubSpot|hubspot.com|sw|US
Zendesk|zendesk.com|sw|US
Freshworks|freshworks.com|sw|US
Zoho|zoho.com|sw|IN
Intuit|intuit.com|sw|US
Unity|unity.com|sw|US
Epic Games|epicgames.com|sw|US
Roblox|roblox.com|sw|US
Electronic Arts|ea.com|sw|US
Ubisoft|ubisoft.com|sw|FR
Tencent|tencent.com|sw|CN
Alibaba Group|alibabagroup.com|sw|CN
Baidu|baidu.com|sw|CN
ByteDance|bytedance.com|sw|CN
Naver|navercorp.com|sw|KR
Kakao|kakaocorp.com|sw|KR
Rakuten|rakuten.com|sw|JP
LY Corporation|lycorp.co.jp|sw|JP
Booking.com|booking.com|sw|NL
Mercado Libre|mercadolibre.com|sw|AR
Sea Limited|sea.com|sw|SG
Grab|grab.com|sw|SG
Flipkart|flipkart.com|sw|IN
Swiggy|swiggy.com|sw|IN
Zomato|zomato.com|sw|IN
Ola|olacabs.com|sw|IN
InMobi|inmobi.com|sw|IN
Postman|postman.com|sw|US
BrowserStack|browserstack.com|sw|IN
Meesho|meesho.com|sw|IN
Nykaa|nykaa.com|sw|IN
Physics Wallah|pw.live|sw|IN
upGrad|upgrad.com|sw|IN
Unacademy|unacademy.com|sw|IN
Coursera|coursera.org|sw|US
Duolingo|duolingo.com|sw|US
Pinterest|pinterest.com|sw|US
Snap|snap.com|sw|US
Reddit|redditinc.com|sw|US
LinkedIn|linkedin.com|sw|US
X|x.com|sw|US
Discord|discord.com|sw|US
Notion|notion.so|sw|US
Miro|miro.com|sw|NL
Asana|asana.com|sw|US
monday.com|monday.com|sw|IL
Wix|wix.com|sw|IL
Automattic|automattic.com|sw|US
Mozilla|mozilla.org|sw|US
Red Hat|redhat.com|sw|US
Canonical|canonical.com|sw|GB
SUSE|suse.com|sw|DE
Vercel|vercel.com|sw|US
Netlify|netlify.com|sw|US
Supabase|supabase.com|sw|US
Palantir|palantir.com|sw|US
Splunk|splunk.com|sw|US
Confluent|confluent.io|sw|US
PagerDuty|pagerduty.com|sw|US
New Relic|newrelic.com|sw|US
Dynatrace|dynatrace.com|sw|US
Grammarly|grammarly.com|sw|US
Dream11|dream11.com|sw|IN
MakeMyTrip|makemytrip.com|sw|IN
Info Edge (Naukri)|infoedge.in|sw|IN
PolicyBazaar|policybazaar.com|sw|IN
Urban Company|urbancompany.com|sw|IN
ShareChat|sharechat.com|sw|IN
Chargebee|chargebee.com|sw|US
Darwinbox|darwinbox.com|sw|IN
Hasura|hasura.io|sw|US
NVIDIA|nvidia.com|semi|US
AMD|amd.com|semi|US
Intel|intel.com|semi|US
TSMC|tsmc.com|semi|TW
SK hynix|skhynix.com|semi|KR
Micron|micron.com|semi|US
Qualcomm|qualcomm.com|semi|US
Broadcom|broadcom.com|semi|US
Texas Instruments|ti.com|semi|US
Analog Devices|analog.com|semi|US
Arm|arm.com|semi|GB
ASML|asml.com|semi|NL
Applied Materials|appliedmaterials.com|semi|US
Lam Research|lamresearch.com|semi|US
KLA|kla.com|semi|US
Tokyo Electron|tel.com|semi|JP
Infineon|infineon.com|semi|DE
NXP Semiconductors|nxp.com|semi|NL
STMicroelectronics|st.com|semi|CH
Renesas|renesas.com|semi|JP
Microchip Technology|microchip.com|semi|US
onsemi|onsemi.com|semi|US
Marvell|marvell.com|semi|US
MediaTek|mediatek.com|semi|TW
GlobalFoundries|gf.com|semi|US
UMC|umc.com|semi|TW
SMIC|smics.com|semi|CN
Synopsys|synopsys.com|semi|US
Cadence|cadence.com|semi|US
Lattice Semiconductor|latticesemi.com|semi|US
Skyworks|skyworksinc.com|semi|US
Qorvo|qorvo.com|semi|US
Monolithic Power Systems|monolithicpower.com|semi|US
Wolfspeed|wolfspeed.com|semi|US
Ambarella|ambarella.com|semi|US
Rambus|rambus.com|semi|US
SiFive|sifive.com|semi|US
Tenstorrent|tenstorrent.com|semi|CA
Kioxia|kioxia.com|semi|JP
Western Digital|westerndigital.com|semi|US
Seagate|seagate.com|semi|US
Sony Semiconductor Solutions|sony-semicon.com|semi|JP
ASE Technology|aseglobal.com|semi|TW
Amkor|amkor.com|semi|US
Tata Electronics|tataelectronics.com|semi|IN
Teradyne|teradyne.com|semi|US
Advantest|advantest.com|semi|JP
Entegris|entegris.com|semi|US
Coherent|coherent.com|semi|US
Nordic Semiconductor|nordicsemi.com|semi|NO
Silicon Labs|silabs.com|semi|US
Realtek|realtek.com|semi|TW
ASM International|asm.com|semi|NL
DISCO|disco.co.jp|semi|JP
Hamamatsu Photonics|hamamatsu.com|semi|JP
Credo|credosemi.com|semi|US
Astera Labs|asteralabs.com|semi|US
Samsung Semiconductor|semiconductor.samsung.com|semi|KR
Apple|apple.com|elec|US
Samsung Electronics|samsung.com|elec|KR
Sony|sony.com|elec|JP
LG Electronics|lg.com|elec|KR
Panasonic|panasonic.com|elec|JP
Xiaomi|mi.com|elec|CN
Huawei|huawei.com|elec|CN
Lenovo|lenovo.com|elec|CN
HP|hp.com|elec|US
Dell Technologies|dell.com|elec|US
ASUS|asus.com|elec|TW
Acer|acer.com|elec|TW
Foxconn|foxconn.com|elec|TW
Pegatron|pegatroncorp.com|elec|TW
Quanta Computer|quantatw.com|elec|TW
Wistron|wistron.com|elec|TW
Jabil|jabil.com|elec|US
Flex|flex.com|elec|US
Canon|global.canon|elec|JP
Nikon|nikon.com|elec|JP
Fujifilm|fujifilm.com|elec|JP
Philips|philips.com|elec|NL
Garmin|garmin.com|elec|CH
GoPro|gopro.com|elec|US
Logitech|logitech.com|elec|CH
Bose|bose.com|elec|US
Sonos|sonos.com|elec|US
OnePlus|oneplus.com|elec|CN
OPPO|oppo.com|elec|CN
vivo|vivo.com|elec|CN
Nothing|nothing.tech|elec|GB
realme|realme.com|elec|CN
Dixon Technologies|dixoninfo.com|elec|IN
boAt|boat-lifestyle.com|elec|IN
Havells|havells.com|elec|IN
Bajaj Electricals|bajajelectricals.com|elec|IN
Bharat Electronics (BEL)|bel-india.in|elec|IN
Murata|murata.com|elec|JP
TDK|tdk.com|elec|JP
Kyocera|kyocera.com|elec|JP
Nintendo|nintendo.com|elec|JP
Valve|valvesoftware.com|elec|US
Raspberry Pi|raspberrypi.com|elec|GB
Arduino|arduino.cc|elec|IT
Keysight|keysight.com|elec|US
Tektronix|tek.com|elec|US
Rohde & Schwarz|rohde-schwarz.com|elec|DE
Corning|corning.com|elec|US
Amphenol|amphenol.com|elec|US
TE Connectivity|te.com|elec|CH
Molex|molex.com|elec|US
Vishay|vishay.com|elec|US
Delta Electronics|deltaww.com|elec|TW
Lite-On|liteon.com|elec|TW
Zebra Technologies|zebra.com|elec|US
Epson|epson.com|elec|JP
Polycab|polycab.com|elec|IN
Kaynes Technology|kaynestechnology.co.in|elec|IN
Siemens|siemens.com|auto|DE
ABB|abb.com|auto|CH
Schneider Electric|se.com|auto|FR
Rockwell Automation|rockwellautomation.com|auto|US
Emerson|emerson.com|auto|US
Honeywell|honeywell.com|auto|US
Mitsubishi Electric|mitsubishielectric.com|auto|JP
FANUC|fanuc.co.jp|auto|JP
Yaskawa|yaskawa-global.com|auto|JP
KUKA|kuka.com|auto|DE
Omron|omron.com|auto|JP
Keyence|keyence.com|auto|JP
Festo|festo.com|auto|DE
Beckhoff|beckhoff.com|auto|DE
Universal Robots|universal-robots.com|auto|DK
Boston Dynamics|bostondynamics.com|auto|US
iRobot|irobot.com|auto|US
Cognex|cognex.com|auto|US
Intuitive Surgical|intuitive.com|auto|US
Locus Robotics|locusrobotics.com|auto|US
GreyOrange|greyorange.com|auto|US
Addverb|addverb.com|auto|IN
UiPath|uipath.com|auto|US
Automation Anywhere|automationanywhere.com|auto|US
Zapier|zapier.com|auto|US
Yokogawa|yokogawa.com|auto|JP
Endress+Hauser|endress.com|auto|CH
SICK|sick.com|auto|DE
Pepperl+Fuchs|pepperl-fuchs.com|auto|DE
Phoenix Contact|phoenixcontact.com|auto|DE
Danfoss|danfoss.com|auto|DK
Hitachi|hitachi.com|auto|JP
Toshiba|global.toshiba|auto|JP
Larsen & Toubro|larsentoubro.com|auto|IN
Agility Robotics|agilityrobotics.com|auto|US
Unitree Robotics|unitree.com|auto|CN
DJI|dji.com|auto|CN
ANYbotics|anybotics.com|auto|CH
Ocado Group|ocadogroup.com|auto|GB
Symbotic|symbotic.com|auto|US
AutoStore|autostoresystem.com|auto|NO
Stäubli|staubli.com|auto|CH
Kawasaki Heavy Industries|global.kawasaki.com|auto|JP
Adobe|adobe.com|des|US
Autodesk|autodesk.com|des|US
Figma|figma.com|des|US
Canva|canva.com|des|AU
Dassault Systèmes|3ds.com|des|FR
PTC|ptc.com|des|US
Ansys|ansys.com|des|US
Bentley Systems|bentley.com|des|US
Trimble|trimble.com|des|US
Blender Foundation|blender.org|des|NL
Maxon|maxon.net|des|DE
Foundry|foundry.com|des|GB
Sketchfab|sketchfab.com|des|US
TurboSquid|turbosquid.com|des|US
CGTrader|cgtrader.com|des|LT
Shutterstock|shutterstock.com|des|US
Getty Images|gettyimages.com|des|US
Envato|envato.com|des|AU
Framer|framer.com|des|NL
Webflow|webflow.com|des|US
Procreate|procreate.com|des|AU
Serif (Affinity)|affinity.serif.com|des|GB
CapCut|capcut.com|des|SG
Alludo (Corel)|alludo.com|des|CA
Altair|altair.com|des|US
Hexagon|hexagon.com|des|SE
Nemetschek|nemetschek.com|des|DE
Graphisoft|graphisoft.com|des|HU
Onshape|onshape.com|des|US
Pixar|pixar.com|des|US
Industrial Light & Magic|ilm.com|des|US
DNEG|dneg.com|des|GB
Weta FX|wetafx.co.nz|des|NZ
Framestore|framestore.com|des|GB
Amazon Web Services|aws.amazon.com|cloud|US
Microsoft Azure|azure.microsoft.com|cloud|US
Google Cloud|cloud.google.com|cloud|US
Cloudflare|cloudflare.com|cloud|US
Akamai|akamai.com|cloud|US
Fastly|fastly.com|cloud|US
DigitalOcean|digitalocean.com|cloud|US
Equinix|equinix.com|cloud|US
Digital Realty|digitalrealty.com|cloud|US
CoreWeave|coreweave.com|cloud|US
Lambda|lambdalabs.com|cloud|US
Vultr|vultr.com|cloud|US
OVHcloud|ovhcloud.com|cloud|FR
Hetzner|hetzner.com|cloud|DE
Yotta Data Services|yotta.com|cloud|IN
CtrlS Datacenters|ctrls.com|cloud|IN
Sify Technologies|sifytechnologies.com|cloud|IN
Nxtra by Airtel|nxtra.in|cloud|IN
AdaniConneX|adaniconnex.com|cloud|IN
Cisco|cisco.com|cloud|US
Arista Networks|arista.com|cloud|US
Juniper Networks|juniper.net|cloud|US
Ciena|ciena.com|cloud|US
Vertiv|vertiv.com|cloud|US
Supermicro|supermicro.com|cloud|US
Hewlett Packard Enterprise|hpe.com|cloud|US
NetApp|netapp.com|cloud|US
Pure Storage|purestorage.com|cloud|US
Nutanix|nutanix.com|cloud|US
VMware|vmware.com|cloud|US
Rackspace|rackspace.com|cloud|US
Alibaba Cloud|alibabacloud.com|cloud|SG
Tencent Cloud|tencentcloud.com|cloud|CN
Huawei Cloud|huaweicloud.com|cloud|CN
Iron Mountain|ironmountain.com|cloud|US
Eaton|eaton.com|cloud|IE
Infinera|infinera.com|cloud|US
E2E Networks|e2enetworks.com|cloud|IN
Netweb Technologies|netwebindia.com|cloud|IN
TCS|tcs.com|its|IN
Infosys|infosys.com|its|IN
Wipro|wipro.com|its|IN
HCLTech|hcltech.com|its|IN
Tech Mahindra|techmahindra.com|its|IN
LTIMindtree|ltimindtree.com|its|IN
Accenture|accenture.com|its|IE
Capgemini|capgemini.com|its|FR
Cognizant|cognizant.com|its|US
IBM|ibm.com|its|US
Deloitte|deloitte.com|its|GB
PwC|pwc.com|its|GB
EY|ey.com|its|GB
KPMG|kpmg.com|its|NL
DXC Technology|dxc.com|its|US
Mphasis|mphasis.com|its|IN
Persistent Systems|persistent.com|its|IN
Coforge|coforge.com|its|IN
L&T Technology Services|ltts.com|its|IN
Hexaware|hexaware.com|its|IN
Zensar|zensar.com|its|IN
KPIT Technologies|kpit.com|its|IN
Tata Elxsi|tataelxsi.com|its|IN
Cyient|cyient.com|its|IN
Birlasoft|birlasoft.com|its|IN
Sonata Software|sonata-software.com|its|IN
Mastek|mastek.com|its|IN
EPAM Systems|epam.com|its|US
Globant|globant.com|its|LU
Thoughtworks|thoughtworks.com|its|US
NTT DATA|nttdata.com|its|JP
Fujitsu|fujitsu.com|its|JP
NEC|nec.com|its|JP
Atos|atos.net|its|FR
Kyndryl|kyndryl.com|its|US
CGI|cgi.com|its|CA
Genpact|genpact.com|its|US
Happiest Minds|happiestminds.com|its|IN
Quest Global|quest-global.com|its|SG
Sasken|sasken.com|its|IN
Tesla|tesla.com|ev|US
BYD|byd.com|ev|CN
Toyota|global.toyota|ev|JP
Volkswagen Group|volkswagen-group.com|ev|DE
BMW Group|bmwgroup.com|ev|DE
Mercedes-Benz Group|group.mercedes-benz.com|ev|DE
Hyundai|hyundai.com|ev|KR
Kia|kia.com|ev|KR
Ford|ford.com|ev|US
General Motors|gm.com|ev|US
Stellantis|stellantis.com|ev|NL
Honda|global.honda|ev|JP
Nissan|nissan-global.com|ev|JP
Tata Motors|tatamotors.com|ev|IN
Mahindra|mahindra.com|ev|IN
Maruti Suzuki|marutisuzuki.com|ev|IN
Ola Electric|olaelectric.com|ev|IN
Ather Energy|atherenergy.com|ev|IN
TVS Motor|tvsmotor.com|ev|IN
Bajaj Auto|bajajauto.com|ev|IN
Hero MotoCorp|heromotocorp.com|ev|IN
Rivian|rivian.com|ev|US
Lucid|lucidmotors.com|ev|US
NIO|nio.com|ev|CN
XPeng|xpeng.com|ev|CN
Li Auto|lixiang.com|ev|CN
Polestar|polestar.com|ev|SE
Volvo Cars|volvocars.com|ev|SE
Waymo|waymo.com|ev|US
Aurora|aurora.tech|ev|US
Mobileye|mobileye.com|ev|IL
Bosch|bosch.com|ev|DE
Continental|continental.com|ev|DE
ZF|zf.com|ev|DE
Denso|denso.com|ev|JP
Valeo|valeo.com|ev|FR
Magna|magna.com|ev|CA
Aptiv|aptiv.com|ev|IE
CATL|catl.com|ev|CN
LG Energy Solution|lgensol.com|ev|KR
Exide Industries|exideindustries.com|ev|IN
Amara Raja|amararaja.com|ev|IN
Adani Green Energy|adanigreenenergy.com|energy|IN
Tata Power|tatapower.com|energy|IN
ReNew|renew.com|energy|IN
Suzlon|suzlon.com|energy|IN
Waaree Energies|waaree.com|energy|IN
Premier Energies|premierenergies.com|energy|IN
Inox Wind|inoxwind.com|energy|IN
JSW Energy|jswenergy.in|energy|IN
NTPC|ntpc.co.in|energy|IN
Reliance Industries|ril.com|energy|IN
Sterling and Wilson|sterlingandwilson.com|energy|IN
NextEra Energy|nexteraenergy.com|energy|US
Enphase Energy|enphase.com|energy|US
SolarEdge|solaredge.com|energy|IL
First Solar|firstsolar.com|energy|US
LONGi|longi.com|energy|CN
JinkoSolar|jinkosolar.com|energy|CN
Trina Solar|trinasolar.com|energy|CN
Canadian Solar|canadiansolar.com|energy|CA
Vestas|vestas.com|energy|DK
Siemens Gamesa|siemensgamesa.com|energy|ES
Ørsted|orsted.com|energy|DK
Iberdrola|iberdrola.com|energy|ES
Enel|enel.com|energy|IT
GE Vernova|gevernova.com|energy|US
Fluence|fluenceenergy.com|energy|US
Sungrow|sungrowpower.com|energy|CN
SMA Solar|sma.de|energy|DE
Form Energy|formenergy.com|energy|US
Commonwealth Fusion Systems|cfs.energy|energy|US
Helion|helionenergy.com|energy|US
TAE Technologies|tae.com|energy|US
Bloom Energy|bloomenergy.com|energy|US
Plug Power|plugpower.com|energy|US
Octopus Energy|octopus.energy|energy|GB
Shell|shell.com|energy|GB
BP|bp.com|energy|GB
TotalEnergies|totalenergies.com|energy|FR
SpaceX|spacex.com|aero|US
Blue Origin|blueorigin.com|aero|US
Boeing|boeing.com|aero|US
Airbus|airbus.com|aero|NL
Lockheed Martin|lockheedmartin.com|aero|US
Northrop Grumman|northropgrumman.com|aero|US
RTX|rtx.com|aero|US
Rocket Lab|rocketlabusa.com|aero|US
Planet Labs|planet.com|aero|US
ISRO|isro.gov.in|aero|IN
Hindustan Aeronautics (HAL)|hal-india.co.in|aero|IN
Skyroot Aerospace|skyroot.in|aero|IN
Agnikul Cosmos|agnikul.in|aero|IN
Pixxel|pixxel.space|aero|IN
Dhruva Space|dhruvaspace.com|aero|IN
ideaForge|ideaforgetech.com|aero|IN
Safran|safran-group.com|aero|FR
Rolls-Royce|rolls-royce.com|aero|GB
Thales|thalesgroup.com|aero|FR
Dassault Aviation|dassault-aviation.com|aero|FR
Embraer|embraer.com|aero|BR
Leonardo|leonardo.com|aero|IT
Relativity Space|relativityspace.com|aero|US
Anduril|anduril.com|aero|US
Joby Aviation|jobyaviation.com|aero|US
Archer Aviation|archer.com|aero|US
Axiom Space|axiomspace.com|aero|US
Firefly Aerospace|fireflyspace.com|aero|US
Palo Alto Networks|paloaltonetworks.com|sec|US
CrowdStrike|crowdstrike.com|sec|US
Fortinet|fortinet.com|sec|US
Zscaler|zscaler.com|sec|US
Okta|okta.com|sec|US
Check Point|checkpoint.com|sec|IL
SentinelOne|sentinelone.com|sec|US
Proofpoint|proofpoint.com|sec|US
Tenable|tenable.com|sec|US
Rapid7|rapid7.com|sec|US
Darktrace|darktrace.com|sec|GB
1Password|1password.com|sec|CA
Snyk|snyk.io|sec|US
Wiz|wiz.io|sec|US
Sophos|sophos.com|sec|GB
Trend Micro|trendmicro.com|sec|JP
Quick Heal|quickheal.com|sec|IN
Sequretek|sequretek.com|sec|IN
CyberArk|cyberark.com|sec|US
Netskope|netskope.com|sec|US
Arctic Wolf|arcticwolf.com|sec|US
Imperva|imperva.com|sec|US
Bitdefender|bitdefender.com|sec|RO
ESET|eset.com|sec|SK
Recorded Future|recordedfuture.com|sec|US
Stripe|stripe.com|fin|US
PayPal|paypal.com|fin|US
Visa|visa.com|fin|US
Mastercard|mastercard.com|fin|US
Block|block.xyz|fin|US
Adyen|adyen.com|fin|NL
Klarna|klarna.com|fin|SE
Revolut|revolut.com|fin|GB
Wise|wise.com|fin|GB
Razorpay|razorpay.com|fin|IN
Paytm|paytm.com|fin|IN
PhonePe|phonepe.com|fin|IN
Zerodha|zerodha.com|fin|IN
Groww|groww.in|fin|IN
CRED|cred.club|fin|IN
Pine Labs|pinelabs.com|fin|IN
Juspay|juspay.io|fin|IN
PayU|payu.com|fin|NL
Plaid|plaid.com|fin|US
Chime|chime.com|fin|US
Robinhood|robinhood.com|fin|US
Coinbase|coinbase.com|fin|US
Nubank|nubank.com.br|fin|BR
Ant Group|antgroup.com|fin|CN
NPCI|npci.org.in|fin|IN
BharatPe|bharatpe.com|fin|IN
Upstox|upstox.com|fin|IN
Angel One|angelone.in|fin|IN
Bloomberg|bloomberg.com|fin|US
Reliance Jio|jio.com|tel|IN
Bharti Airtel|airtel.in|tel|IN
Vodafone Idea|myvi.in|tel|IN
Verizon|verizon.com|tel|US
AT&T|att.com|tel|US
T-Mobile|t-mobile.com|tel|US
Vodafone|vodafone.com|tel|GB
Deutsche Telekom|telekom.com|tel|DE
Orange|orange.com|tel|FR
NTT|group.ntt|tel|JP
SoftBank|softbank.jp|tel|JP
Singtel|singtel.com|tel|SG
Nokia|nokia.com|tel|FI
Ericsson|ericsson.com|tel|SE
Tejas Networks|tejasnetworks.com|tel|IN
STL (Sterlite Technologies)|stl.tech|tel|IN
HFCL|hfcl.com|tel|IN
`;
const seen = new Set();
export const COMPANIES = RAW.trim().split('\n').map(l => l.split('|').map(s => s.trim()))
  .filter(([n, d, f, c]) => d && d !== 'skip' && FIELDS[f] && COUNTRIES[c] && !seen.has(d) && seen.add(d))
  .map(([n, d, f, c]) => ({ n, d, f, c }));
