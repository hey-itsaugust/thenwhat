import {launchGoals} from './launch-catalog.js';
import {isAvailableMarket,goalGroup} from './market-status.js';
// A goal owns its question set and resource matches. New categories require data only.
const I=(id,action)=>({id,action});
const C=(id,label,detail,why,items,steps,variants=null)=>({id,label,detail,why,items,steps,variants});
const G=(id,label,detail,question,choices,context=null,notice='')=>({id,label,detail,question,choices,context,notice});
const D=(id,label,short,description,icon,color,goals)=>({id,label,short,description,icon,color,goals});
const device={question:"What will you work on?",help:"We'll recommend a workflow you can actually run.",options:[{id:"phone",label:"Phone only",detail:"Mobile-first editing"},{id:"desktop",label:"Computer",detail:"Desktop recording and editing"}]};
const stage={question:"Where are you starting?",help:"The roadmap adapts to your current experience.",options:[{id:"new",label:"Starting from scratch",detail:"Show me a small, practical first step."},{id:"existing",label:"I've already tried this",detail:"Help me improve or get unstuck."}]};
export {stage};
export const categories=[
D("ai","AI & Automation","Automate work","Make routine work easier or understand AI.","ai","#dbf3bc",[
 G("automate","Automate repetitive work","Connect tasks, documents or workflows.","What kind of workflow?",[
  C("visual","Visual, low-code automation","Connect steps visually, without writing a whole app.","A visual flow makes triggers, inputs and outputs visible before you connect real accounts.",[I("nodered","Create the example Inject → Debug flow."),I("n8n","Try the first workflow with dummy inputs.")],["Write down one repeatable task and its input/output.","Run a harmless example using dummy data.","Replace only one step with your own non-sensitive test data."]),
  C("code","Automate developer tasks","Run tests or scripts when code changes.","A version-controlled workflow is reproducible and reviewable.",[I("gha","Follow the quickstart in a new test repository."),I("nodered","Use a local flow if a visual integration fits better.")],["Choose a harmless test script.","Create a test-only workflow that runs it.","Inspect logs and confirm the output before applying it to a project."])
 ]),
 G("learn-ai","Understand or build with AI","Learn the foundations before choosing models.","What do you want to learn?",[
  C("concepts","Understand AI","No coding required to begin.","Start with concepts and practical limitations, then move into hands-on learning.",[I("elements","Open the introductory course and complete the first section."),I("ml","Read the introduction before trying an exercise.")],["Write one question about how AI works.","Complete a beginner section and summarize it in your own words.","Compare a simple AI prediction with a known answer."]),
  C("models","Build with language models","Explore models, datasets and evaluation.","The LLM course gives a structured technical route, with ML concepts as support.",[I("hf","Read chapter one and follow the first appropriate example."),I("ml","Review the model-training and evaluation foundations.")],["Choose a tiny, non-sensitive test dataset.","Work through a local or free example; check compute requirements.","Record the result and what the model got wrong."])
 ])
]),
D("creator","Creator Economy","Create content","Plan, record, design and edit content.","creator","#f5d5bf",[
 G("shorts","Make short-form videos","Build a repeatable video workflow.","How do you want to appear?",[
  C("faceless","Faceless content","Use screen footage, text, diagrams or your own recordings.","A simple screen or text-led story makes face-free clips possible without relying on generated footage.",[],["Write a one-sentence problem and one useful answer.","Capture your own footage or create a simple visual.","Cut a short vertical clip, add captions and review it muted."],{
   phone:{items:[I("ytregions","Check whether YouTube Create supports your phone and country."),I("ytcreate","Open the editor guide and make a short project.")],why:"You selected faceless and phone-only; start with a mobile editor if your device and location are supported."},
   desktop:{items:[I("obs","Create a short screen recording of your own app or workflow."),I("kdenlive","Import the recording, trim it and export a vertical test.")],why:"You selected faceless content on a computer; OBS captures the demo and Kdenlive turns it into a short clip."}}),
  C("camera","On-camera content","Talk to your audience directly.","Prioritize a clear first sentence and a simple edit instead of expensive gear.",[],["Write a short hook and a single clear point.","Record a test using natural light and clear audio.","Trim pauses, add captions and export a short draft."],{
   phone:{items:[I("ytregions","Check supported devices first."),I("ytcreate","Create a project from your own recorded clip.")],why:"Your phone can be the starting recording and editing device if the app supports it."},
   desktop:{items:[I("obs","Set a camera source and record a 15-second test."),I("kdenlive","Trim the clip and export a test."),I("audacity","Optional: trim your separately recorded voice.")],why:"A desktop recording and editing workflow gives you control over framing, pacing and audio."}})
 ],device),
 G("design","Make visuals for social posts","Create reusable graphics or edit photos.","What are you making?",[
  C("type","Quote cards and vector graphics","Clean typography, icons and layouts.","Vector tools make layouts scalable and reusable.",[I("inkscape","Follow the basic drawing tutorial and create a two-color layout."),I("photopea","Use browser editing if you need a raster export.")],["Pick one message and one layout size.","Create a simple two-color reusable template.","Export a sample and view it at phone-feed size."]),
  C("photo","Images and thumbnails","Crop, composite or edit a photo.","A raster editor works directly with photo layers and crops.",[I("photopea","Read the layers and selection lessons."),I("krita","Try the interface and basic image editing workflow.")],["Choose an image you have rights to use.","Create a legible crop with one focal point.","Export a preview and test it at a small size."])
 ])
]),
D("gaming","Gaming & Virtual Worlds","Build a game","Learn game design and interactive worlds.","game","#dcdaf7",[
 G("first-game","Make my first game","Create something playable, not just a project folder.","How would you like to build?",[
  C("visual","Visual events, little code","Build using rules rather than coding everything.","Start with a small game loop and learn by changing visible behavior.",[I("gdevelop","Choose a beginner tutorial and reproduce the sample.")],["Pick one mechanic such as collecting items.","Follow a starter tutorial with a tiny map.","Change one rule and play-test it."]),
  C("code","Learn a game engine","Write scripts and understand game logic.","Godot's first 2D game tutorial provides a complete practice project.",[I("godot","Follow the 2D tutorial step by step.")],["Install Godot and create a new project.","Reproduce the tutorial with the provided practice assets.","Make one change and confirm it runs."])
 ]),
 G("virtual-world","Build a virtual world","Learn to create spaces and environments.","What sort of world?",[
  C("social-world","Social or playable experience","Build for a creator ecosystem.","The official creator curriculum covers the platform's workflow and constraints.",[I("roblox","Open the first-experience curriculum and review publishing rules.")],["Create a private practice experience.","Add one small interactive element.","Play-test privately before sharing."]),
  C("scene","3D environment or scene","Create a modeled world as an asset.","Blender is a practical starting place for modeling and scene creation.",[I("blender","Read the modeling introduction."),I("godot","Later, explore a basic interactive scene using engine docs.")],["Make a simple room from primitive shapes.","Adjust materials and lighting.","Save a project and render a still."])
 ])
]),
D("health","Health & Longevity","Build healthy habits","Find reliable information on movement and rest.","health","#d9ebd8",[
 G("movement","Become more active","Find general, evidence-informed physical activity guidance.","What do you need?",[
  C("start","Start moving regularly","Begin with manageable activity.","Official public-health guidance helps you learn general recommendations without an individualized exercise prescription.",[I("who","Read the age-appropriate physical activity section."),I("nhs","Review adult activity guidance if applicable.")],["Read the guidance that applies to your age and circumstances.","Write down your current routine and choose a manageable activity.","If you have symptoms, injury or a relevant condition, ask a qualified clinician before changing your routine."]),
  C("understand","Understand activity guidelines","Learn what the recommendations mean.","WHO and NHS explain the benefits and general activity categories.",[I("who","Read the factsheet's benefits and recommendations."),I("nhs","Compare the adult recommendations and examples.")],["Identify which guidance applies to you.","Compare examples with your current routine.","Discuss individual limitations with a qualified clinician."])
 ],null,"General educational information only. This is not a diagnosis, treatment plan or personalized exercise prescription."),
 G("sleep","Learn about healthier sleep","Understand general habits and when to get support.","What are you looking for?",[
  C("habits","Understand sleep hygiene","Build awareness of regular sleep habits.","CDC explains sleep quality, habits and age-related guidance.",[I("sleep","Read the habits and recommended sleep sections.")],["Read general sleep guidance for your age.","Note your usual bedtime and waking time for a few days.","Choose one general habit to discuss or try if appropriate."]),
  C("problems","Know when to seek help","Find reputable information on persistent sleep problems.","General pages can help you prepare for a clinical visit, but they cannot diagnose sleep disorders.",[I("sleep","Read the sleep problems and healthcare-provider section.")],["Write down recurring concerns and how long they've occurred.","Keep a brief diary if useful for your clinician.","Arrange a consultation with a qualified local healthcare provider if sleep problems persist."])
 ],null,"This route provides education, not diagnosis or treatment. Seek urgent local medical help for an emergency.")
]),
D("finance","Personal Finance & Fintech","Understand money","Learn budgeting and investing basics from official sources.","finance","#dbe5f7",[
 G("budget","Make a basic budget","Find a worksheet or a financial-literacy guide.","Which context fits you?",[
  C("india","India","India-specific consumer education.","RBI's public financial-literacy material uses the Indian banking context.",[I("rbi","Read the budgeting and savings section (PDF).")],["List take-home income and essential expenses privately.","Use the guide to draft a budget.","Review spending over a month; get qualified advice for debt or legal issues."]),
  C("us","United States","US-specific consumer education.","CFPB offers practical worksheets for spending and planning.",[I("cfpb","Choose the spending tracker and cash-flow budget worksheets.")],["Track actual spending using a worksheet.","Separate regular costs from irregular ones.","Review the plan; consult a qualified advisor for individual advice."]),
  C("other","Another country","General budgeting information.","The CFPB worksheet can help with basic arithmetic, but US financial rules do not apply everywhere.",[I("cfpb","Use the generic spending tracker as a worksheet, not US regulatory guidance.")],["Record income and regular expenses in your local currency.","Use the worksheet categories as a starting point.","Check your local financial regulator for applicable rules."])
 ],null,"Educational resources only; no investment recommendation, personalized financial advice, or financial transactions."),
 G("invest","Understand investing risks","Learn concepts before considering a financial product.","Which country is relevant?",[
  C("india","India","Start with the local regulator.","SEBI provides investor education in the Indian securities context.",[I("sebi","Explore the educational resources and fraud-awareness information.")],["Learn the relationship between risk and return.","Check the regulator's warnings and registration information.","Consult a suitably qualified professional before making personal investment decisions."]),
  C("us","United States","Start with US investor education.","Investor.gov provides basic explanations and warnings from the SEC.",[I("investor","Read the introduction to investing and risk-related educational material.")],["Understand basic risks and fees.","Learn how to verify a professional.","Obtain qualified advice if making a personal decision."]),
  C("other","Another country","General concepts, local rules vary.","Learn concepts from the official US education resource while recognizing local regulations differ.",[I("investor","Use the educational overview for general concepts only.")],["Read about risk and diversification.","Find your country's securities regulator.","Seek qualified local financial advice."])
 ],null,"No recommendation to buy, sell, open an account, or invest a specific amount.")
]),
D("education","Personalized Education","Learn a skill","Turn a vague learning goal into a practical course path.","learn","#f2e5b4",[
 G("code","Learn to code","Choose a path based on what you want to make.","What interests you?",[
  C("web","Websites and web apps","Learn HTML, CSS and JavaScript.","MDN has a structured fundamentals track; freeCodeCamp offers exercises.",[I("mdn","Begin the getting started modules."),I("fcc","Choose a relevant web development section.")],["Create a small HTML page.","Add layout and a simple JavaScript interaction.","Practice by modifying the page without following the exact example."]),
  C("cs","Computer science foundations","Learn algorithms and programming concepts.","CS50 focuses on computational thinking and problem-solving.",[I("cs50","Start the first lecture and associated practice problem."),I("fcc","Use exercises for additional coding practice.")],["Read the course requirements.","Work through the first problem.","Explain your solution and test it with different inputs."])
 ]),
 G("math","Rebuild my math skills","Find learning materials at the right level.","Which subject?",[
  C("basics","Arithmetic and pre-algebra","Strengthen core concepts.","Khan Academy organizes math lessons by topic and level.",[I("khan","Find arithmetic or pre-algebra and use a practice exercise.")],["Try a few practice questions to find your level.","Work on one weak topic.","Retest the topic after the lesson."]),
  C("higher","Algebra and calculus","Work through more advanced concepts.","Topic-based learning and practice lets you revisit gaps.",[I("khan","Choose algebra or calculus at the appropriate level.")],["Pick one topic you struggle with.","Watch or read the explanation and solve practice problems.","Record the mistakes you made and revisit them."])
 ])
]),
D("robotics","Robotics","Build & simulate","Explore harmless beginner electronics and robots.","robot","#e8d9ce",[
 G("electronics","Learn electronics","Practice with low-voltage boards or simulations.","What equipment do you have?",[
  C("none","No hardware yet","Start with virtual examples.","A simulator removes the need to buy parts just to learn basic logic.",[I("wokwi","Open the Arduino starter examples."),I("arduino","Compare the official Blink example with the simulated LED.")],["Run the simulated Blink example.","Change the blink interval and observe the output.","Document the relationship between the code and behavior."]),
  C("board","A beginner board","Try an on-board LED or other safe starter example.","Use manufacturer's first-step guidance for your board.",[I("arduino","If you own a compatible Arduino board, follow its built-in LED example."),I("microbit","If you have a micro:bit, use its introductory lessons.")],["Confirm your exact educational board model.","Follow only the matching low-voltage built-in example.","Test one small change and record the result."])
 ],null,"Only educational, low-voltage projects. Do not work on mains electricity or safety-critical equipment."),
 G("simulation","Simulate a robot","Explore robot logic without real-world hardware risk.","What do you want to practice?",[
  C("motion","Basic virtual robot motion","Learn how simulated movement works.","Webots provides tutorial environments for educational robots.",[I("webots","Open the introductory simulation tutorials.")],["Install or open the supported simulation environment.","Load a harmless educational sample robot.","Change a simple motion parameter in simulation and observe the result."]),
  C("logic","Sensors and logic","Practice inputs and outputs virtually.","A board simulator is suited to small input/output examples.",[I("wokwi","Choose a simple LED or button example."),I("microbit","Review introductory input/output examples.")],["Run a simple simulated button-to-LED example.","Change one condition and observe the result.","Write down the input and output behavior."])
 ])
]),
D("privacy","Cybersecurity & Privacy","Protect yourself","Strengthen accounts and reduce unnecessary data exposure.","shield","#d8e8ed",[
 G("accounts","Secure my online accounts","Strengthen sign-in settings with established guides.","What's your priority?",[
  C("password","Better passwords","Use unique passwords and a password manager.","EFF's guide explains practical password choices and storage.",[I("effpass","Read the password manager and unique-password guidance."),I("eff2fa","Review the role of a second factor.")],["Identify two critical accounts without entering their passwords here.","Use the official security settings for those accounts.","Set up unique passwords and store recovery details securely."]),
  C("2fa","Enable two-factor authentication","Add a second sign-in step.","Use official account settings and understand recovery before switching.",[I("eff2fa","Read how to choose and enable a second factor."),I("googlecheck","If using Google, open its official Security Checkup.")],["Check recovery options before changing anything.","Follow each service's official 2FA settings.","Securely store backup methods; never share verification codes."])
 ]),
 G("privacy-basics","Reduce my digital exposure","Review accounts and improve privacy habits.","Where do you want to start?",[
  C("google","Review my Google account","Use Google's own settings.","A first-party account check helps you review sign-in and account access.",[I("googlecheck","Open Google Security Checkup in your own signed-in account."),I("eff2fa","Learn how to secure sign-ins.")],["Review recognized devices and recovery options.","Review third-party app permissions in official settings.","Make only changes you understand; keep recovery access."]),
  C("general","Improve privacy across accounts","Start with a broader personal security routine.","Unique passwords and second factors reduce avoidable account risks.",[I("effpass","Review password hygiene guidance."),I("eff2fa","Read how to safely add a second factor.")],["Make a private list of key accounts.","Check each service's own privacy and recovery settings.","Work through one account at a time."])
 ])
]),
D("social","Dating & Social Connection","Connect with people","Find connection resources while respecting privacy and boundaries.","social","#f4dce7",[
 G("connection","Find ways to meet or reconnect","Explore social activities and connection.","Where would you start?",[
  C("local","Meet people through activities","Find groups around a shared interest.","Local interest-based activities give a concrete shared context for conversation.",[I("whosteps","Read the WHO examples of everyday connection steps."),I("meetup","Enter your location and choose a relevant public group.")],["Choose one interest you genuinely enjoy.","Find a reputable group and check its location, organizer and cost.","Attend only if you feel comfortable; respect boundaries."]),
  C("existing","Reconnect with people I know","Start with a low-pressure conversation.","WHO's social-connection material explains the importance of relationship quality.",[I("whosocial","Read about the different aspects of social connection."),I("whosteps","Review examples of practical everyday actions.")],["Think of a person you would like to reconnect with.","Send a simple low-pressure message if appropriate.","Respect their response or decision not to respond."])
 ]),
 G("safe-dating","Date more safely","Read trustworthy online and in-person safety resources.","What do you want to understand?",[
  C("online","Online safety","Understand common scam and privacy risks.","Official safety information helps you spot warning signs without making assumptions about another person.",[I("ftc","Read the romance scam warning signs."),I("rainn","Review online dating safety information.")],["Read safety guidance before sharing personal details.","Avoid financial requests or pressure from someone you've only met online.","Use official platform reporting and qualified local support when needed."]),
  C("inperson","Meeting in person","Prepare for a safe, respectful meeting.","RAINN offers general risk-reduction guidance and emphasizes boundaries.",[I("rainn","Read the meeting-in-person safety guidance."),I("ftc","Review financial scam warning signs.")],["Agree on a public, comfortable setting.","Make your own travel arrangements and tell a trusted person if appropriate.","Respect consent and boundaries; leave if you feel unsafe."])
 ],null,"Dating guidance is general safety education for adults. No safety measure guarantees safety; use local emergency or support services as appropriate.")
]),
D("identity","Digital Fashion & Identity","Design an identity","Experiment with virtual style and visual design.","identity","#e1dbed",[
 G("fashion","Create digital clothing","Explore virtual clothing or 3D design.","What do you want to make?",[
  C("avatar","Avatar clothing","Learn a platform's clothing workflow.","The official Roblox guide explains its classic clothing requirements.",[I("robloxclothes","Read the templates and upload requirements before creating anything."),I("photopea","Practice editing a template with layers.")],["Read the platform rules and costs before uploading.","Make a sample design using assets you own.","Preview privately before deciding to publish."]),
  C("3d","3D garment concepts","Learn modeling fundamentals before complex clothing.","Blender gives you a foundation for 3D shapes and materials.",[I("blender","Start with the modeling introduction."),I("krita","Sketch a concept before modeling.")],["Sketch an original simple garment shape.","Build a basic 3D form from simple meshes.","Save the draft and render a preview."])
 ]),
 G("brand","Create my visual identity","Make an icon, profile image or consistent layout.","What style of asset?",[
  C("vector","Logo and simple icon","Design a clean scalable mark.","Vector design is suited to scalable, simple identities.",[I("inkscape","Learn path and shape tools."),I("photopea","Test raster export or placement in a mockup.")],["Decide the feeling your identity should convey.","Sketch three original simple symbols.","Test the strongest concept at avatar size."]),
  C("illustrated","Illustration or avatar","Create original artwork from scratch.","Krita is geared toward drawing and image creation.",[I("krita","Follow the getting started drawing guide."),I("blender","Optional: explore 3D if your concept calls for it.")],["Sketch three original silhouettes.","Choose one and test a small color palette.","Export a square avatar preview."])
 ])
])
];
// A specific creator goal requested as one example of the deeper cross-market experience.
categories.find(c=>c.id==="creator").goals.push(
 G("fashion-creator","Become a fashion content creator","Learn styling, develop a niche, and choose the right publishing platform.","Which kind of fashion content interests you?",[
   C("style","Personal style & outfit inspiration","Style looks, explain choices, shoot original outfits.","Style-focused content demonstrates a concrete transformation rather than repeating fashion clichés.",[I("fashionstyle","Watch the styling and posing example; identify how the creator changes framing and outfits."),I("fashionfilm","Study the editing sequence, not the creator's exact script or footage.")],["Select three outfits using clothing you already own.","Write a one-sentence story for each outfit: a problem, choice, or lesson.","Shoot three original sequences, then test the strongest one."]),
   C("analysis","Fashion analysis & trends","Explain aesthetics, history, design, or trends.","Analysis can build a voice through original interpretation, research and visual explanation.",[I("gtrend","Compare interest in two fashion topics and read related search queries."),I("inkscape","Create an original visual diagram or mood-board element.")],["Choose one trend, designer, technique or material you can research.","Collect first-party sources and write your own point of view.","Make an original visual or narrated explanation with appropriate rights and attribution."]),
   C("thrift","Thrift, budget & wardrobe challenges","Help people make more of clothing they already have.","Budget-led styling is concrete and relatable; start with your own items rather than buying inventory.",[I("fashionfilm","Study the framing and edit structure of a practical outfit video."),I("gtrend","Compare relevant wardrobe or styling search terms.")],["Pick one item you already own and three ways to style it.","Write an honest comparison without inventing prices or claims.","Film or photograph the combinations and explain trade-offs."])
 ],null,"Creator earnings are not guaranteed. Review platform rules, country availability, commercial disclosures and intellectual-property rights before publishing or monetizing.")
);
// Keep earlier research in source and in previous saved journeys. Only four
// reviewed launch markets accept new journeys in the initial public concept.
const titles={creator:'Creator & Freelancing',education:'Education & Career Skills'};
const baseGroups={automate:'Workflow automation','learn-ai':'AI foundations',shorts:'Video & social platforms',design:'Design & media freelancing','fashion-creator':'Video & social platforms',code:'Programming & web',math:'Student & learning habits',accounts:'Account & scam protection','privacy-basics':'Personal & professional privacy'};
for(const c of categories){
 if(titles[c.id])c.label=titles[c.id];
 c.available=isAvailableMarket(c.id);
 for(const g of c.goals)if(baseGroups[g.id])g.group=baseGroups[g.id];
 c.goals.push(...(launchGoals[c.id]||[]));
}
export const groupsFor=c=>[...new Set(c?.goals.map(goalGroup)||[])].map(id=>({id,label:id,detail:'Explore '+id.toLowerCase()+' goals.'}));
export const totalGoals=categories.reduce((n,c)=>n+c.goals.length,0);
export const launchGoalCount=categories.filter(c=>c.available).reduce((n,c)=>n+c.goals.length,0);

