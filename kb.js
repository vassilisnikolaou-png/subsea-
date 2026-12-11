/* Subsea Explorer – knowledge base for the on-screen assistant.
   HOW TO ADD AN ANSWER (also see kb_custom.js and README_CHAT_GR.txt):
     K('unique-id', 'keyword, another keyword, multi word phrase', 'Απάντηση στα ελληνικά', 'Answer in English', {options});
   - keywords: Greek, English (Greeklish is matched automatically – no need to write it)
   - the Greeklish answer is generated automatically from the Greek text
   - options: q:['sample question',..]  more:['other-id',..] (follow-up chips)  src:'Source text'
              act:{go:'dive',kind:'wind'}  actLabel:{el:'..',en:'..'}   gr:'custom greeklish answer'
   Use \n for a new line and **bold** for bold text. */
window.KB=[];
function K(id,kw,el,en,o){ o=o||{}; o.id=id; o.kw=kw.split(',').map(function(s){return s.trim();}).filter(Boolean); o.el=el; o.en=en; window.KB.push(o); }
window.K=K;
var WEB='hellenic-cables.com';

/* ------------------------------------------------------------------ chat basics */
K('greet','hello, hi, hey, γεια, γειά, καλημέρα, καλησπέρα, χαίρετε, yassou, yasou, good morning, good evening',
 'Γεια σας! Είμαι ο βοηθός του Subsea Explorer. Μπορώ να σας πω για τα έργα υποθαλάσσιων καλωδίων της Hellenic Cables, τις εγκαταστάσεις της και το πώς να περιηγηθείτε στην εφαρμογή. Τι θα θέλατε να μάθετε;',
 'Hello! I am the Subsea Explorer assistant. I can tell you about Hellenic Cables\' subsea cable projects, its facilities, and how to explore this app. What would you like to know?',
 {more:['app-what','c-about','c-numbers']});
K('thanks','thanks, thank you, ευχαριστώ, ευχαριστω, ευχαριστούμε, thx, mpravo, μπράβο, great, super',
 'Παρακαλώ! Αν θέλετε κάτι ακόμη, ρωτήστε με.','You are welcome! Ask me anything else you like.');
K('bye','bye, goodbye, αντίο, αντιο, τα λέμε, see you','Αντίο και καλή συνέχεια στην περιήγηση!','Goodbye, and enjoy exploring!');
K('who-are-you','who are you, what are you, are you ai, are you a robot, ποιος είσαι, ποια είσαι, τι είσαι, είσαι ρομπότ, βοηθός, assistant',
 'Είμαι ο ψηφιακός βοηθός του Subsea Explorer. Απαντώ μόνο με πληροφορίες που έχουν εγκριθεί και προέρχονται από την εφαρμογή και τις επίσημες πηγές της Hellenic Cables, και λειτουργώ πλήρως χωρίς σύνδεση στο internet.',
 'I am the digital assistant of Subsea Explorer. I only answer with approved information taken from this app and from official Hellenic Cables sources, and I work fully offline.',
 {more:['help','c-about']});
K('help','help, help me, can you help, βοηθήσεις, βοηθήσετε, βοηθάς, what can you do, what can i ask, βοήθεια, βοηθεια, τι μπορώ να ρωτήσω, τι μπορείς να κάνεις, τι ξέρεις',
 'Μπορείτε να με ρωτήσετε π.χ.:\n• «Τι είναι η Hellenic Cables;»\n• «Πόσα έργα υπάρχουν στη Γερμανία;»\n• «Πες μου για τη διασύνδεση Κρήτης–Πελοποννήσου»\n• «Πού βρίσκονται τα εργοστάσια;»\n• «Τι είναι το Dive Below;»\n• «Από τι αποτελείται ένα υποθαλάσσιο καλώδιο;»\nΜπορώ να μεταφέρω και την εφαρμογή στην αντίστοιχη οθόνη.',
 'You can ask me, for example:\n• "What is Hellenic Cables?"\n• "How many projects are in Germany?"\n• "Tell me about the Crete–Peloponnese interconnection"\n• "Where are the factories?"\n• "What is Dive Below?"\n• "What is a subsea cable made of?"\nI can also take the app to the matching screen.',
 {more:['app-what','c-plants','t-layers']});

K('app-home','exit, leave, close the app, quit, back to start, go home, home button, βγω, βγώ, φεύγω, κλείσω την εφαρμογή, έξοδος, αρχική, επιστροφή, πίσω στην αρχή',
 'Για να επιστρέψετε στην αρχική οθόνη πατήστε το κουμπί **Home** πάνω δεξιά. Το πλήρες κλείσιμο της εφαρμογής γίνεται μόνο από το προσωπικό της έκθεσης.',
 'To return to the start screen press the **Home** button at the top right. Closing the application completely can only be done by the exhibition staff.',
 {act:{go:'intro'},actLabel:{el:'Επιστροφή στην αρχή',en:'Back to start'}});

/* ------------------------------------------------------------------ about this app */
K('app-what','subsea explorer, this app, this program, this application, what is this, εφαρμογή, εφαρμογη, πρόγραμμα, προγραμμα, τι είναι αυτό, τι είναι αυτη, τι βλέπω, τι κάνει',
 'Το **Subsea Explorer** είναι μια διαδραστική εφαρμογή αφής για τα έργα υποθαλάσσιων και χερσαίων καλωδίων της Hellenic Cables. Περιλαμβάνει παγκόσμιο χάρτη έργων, τις εγκαταστάσεις παραγωγής, ταινίες, ζωντανή Γη με ημέρα/νύχτα, μια εικονική «βουτιά» στον βυθό (Dive Below) και τρισδιάστατη τομή καλωδίου. Λειτουργεί πλήρως χωρίς internet.',
 '**Subsea Explorer** is an interactive touch application about the subsea and land cable projects of Hellenic Cables. It includes a world map of projects, the production facilities, films, a live Earth with day and night, a virtual dive to the seabed (Dive Below) and a 3D cable cut-away. It works fully offline.',
 {more:['app-howto','app-dive','app-cable']});
K('app-howto','how to use, how do i use, how does it work, instructions, navigate, navigation, πώς χρησιμοποιώ, πως χρησιμοποιω, οδηγίες, οδηγιες, πώς λειτουργεί, πως λειτουργει, πλοήγηση, πως πατάω, πώς πηγαίνω',
 'Πατήστε τα κουμπιά στην επάνω μπάρα για να αλλάξετε οθόνη: **World map, Facilities, Films, Live Earth, Cable, Dive below**. Σε κάθε οθόνη σύρετε με το δάχτυλο για να περιστρέψετε ή να μετακινήσετε και κάντε pinch (δύο δάχτυλα) για μεγέθυνση. Το κουμπί **Home** σάς πάει στην αρχή.',
 'Tap the buttons on the top bar to switch screens: **World map, Facilities, Films, Live Earth, Cable, Dive below**. On every screen drag with your finger to rotate or pan and pinch with two fingers to zoom. The **Home** button takes you back to the start.',
 {more:['app-map','app-dive','app-cable']});
K('app-map','world map, map, χάρτης, χαρτης, χάρτη, pins, project map, έργα στον χάρτη, πού βρίσκονται τα έργα',
 'Στον **World map** βλέπετε όλα τα έργα με χρωματιστές καρφίτσες: **γαλάζιο** για υπεράκτια αιολικά, **κεχριμπαρί** για διασυνδέσεις και **μωβ** για άλλα υποθαλάσσια έργα. Επιλέξτε μια χώρα και μετά ένα έργο για να δείτε τα στοιχεία του, ή φιλτράρετε ανά τύπο.',
 'On the **World map** you see every project as a coloured pin: **cyan** for offshore wind, **amber** for interconnectors and **purple** for other subsea work. Pick a country, then a project to see its details, or filter by type.',
 {act:{go:'map'},more:['app-dive','stats-total']});
K('app-facilities','facilities screen, facilities, plants screen, εγκαταστάσεις στην εφαρμογή, οθόνη εγκαταστάσεων',
 'Η οθόνη **Facilities** δείχνει τα εργοστάσια και τις βοηθητικές μονάδες της Hellenic Cables με φωτογραφίες, στοιχεία παραγωγής, διεύθυνση και, όπου υπάρχει, ταινία της εγκατάστασης.',
 'The **Facilities** screen shows the plants and supporting units of Hellenic Cables with photos, production figures, addresses and, where available, a film of the site.',
 {act:{go:'fac'},more:['c-plants']});
K('app-films','films screen, films, videos, video, ταινίες, ταινια, βίντεο, βιντεο, corporate film, εταιρική ταινία, δείξε ταινία, play film',
 'Στην οθόνη **Films** υπάρχουν η εταιρική ταινία της Hellenic Cables και ταινίες των εγκαταστάσεων. Πατήστε μια ταινία για να παίξει· μπορείτε να την κλείσετε με το **✕ CLOSE** ή να την δείτε σε πλήρη οθόνη.',
 'The **Films** screen holds the Hellenic Cables corporate film and facility films. Tap a film to play it; close it with **✕ CLOSE** or watch it full screen.',
 {act:{go:'films'},actLabel:{el:'Άνοιγμα ταινιών',en:'Open films'}});
K('app-earth','live earth, earth, globe, γη, γήινη σφαίρα, υδρόγειος, ημέρα νύχτα, day night, ζωντανή γη, ήλιος, sun, terminator',
 'Η **Live Earth** είναι μια τρισδιάστατη Γη με πραγματική ημέρα και νύχτα: η θέση του Ήλιου υπολογίζεται από την τρέχουσα ώρα UTC. Φαίνονται σύννεφα, φώτα πόλεων τη νύχτα και οι καρφίτσες των έργων, με τόξα που ξεκινούν από την Κόρινθο.',
 'The **Live Earth** is a 3D globe with real day and night: the Sun\'s position is calculated from the current UTC time. You see clouds, city lights at night and the project pins, with arcs starting from Corinth.',
 {act:{go:'earth'},more:['app-dive']});
K('app-dive','dive below, dive, βουτιά, βουτιά, βυθός, βυθο, seabed, sea floor, underwater, υποβρύχια, κάτω από τη θάλασσα, rov scene, power flow',
 'Το **Dive Below** σάς πάει στον βυθό. Ο ROV (υποβρύχιο ρομποτικό όχημα) ακολουθεί το καλώδιο ανάμεσα σε ψάρια, μέδουσες και φύκια. Επιλέξτε σκηνή: **Offshore wind**, **Interconnector** ή **Telecom / other**. Με το **POWER FLOW** βλέπετε ροή ισχύος μέσα στο καλώδιο. Το βάθος που εμφανίζεται είναι προσομοίωση.',
 '**Dive Below** takes you to the seabed. The ROV (remotely operated vehicle) follows the cable past fish, jellyfish and kelp. Choose a scene: **Offshore wind**, **Interconnector** or **Telecom / other**. **POWER FLOW** shows power travelling through the cable. The depth shown is simulated.',
 {act:{go:'dive'},more:['app-rov','app-cable']});
K('app-rov','rov, remotely operated vehicle, ρομπότ, υποβρύχιο όχημα, ρομποτικό όχημα, τι είναι ο rov, υποβρύχιο ρομπότ',
 'Ο **ROV** (Remotely Operated Vehicle) είναι ένα υποβρύχιο ρομποτικό όχημα που ελέγχεται από την επιφάνεια. Στα έργα υποθαλάσσιων καλωδίων χρησιμοποιείται για επιθεώρηση της διαδρομής, παρακολούθηση της τοποθέτησης και έλεγχο της κατάστασης του καλωδίου. Στο Dive Below το ρομπότ που βλέπετε είναι εικονογράφηση.',
 'An **ROV** (Remotely Operated Vehicle) is an underwater robot controlled from the surface. In subsea cable projects it is used to survey the route, monitor installation and inspect the cable. The robot in Dive Below is an illustration.',
 {act:{go:'dive'},more:['app-dive']});
K('app-cable','cable cut-away, cut away, cross section, cross-section, layers screen, 3d cable, καλώδιο 3d, διατομή, τομή καλωδίου, στρώματα, explode',
 'Η οθόνη **Cable** δείχνει ένα τρισδιάστατο καλώδιο με «κομμένα» στρώματα. Περιστρέψτε το με το δάχτυλο, πατήστε το όνομα ενός στρώματος για να δείτε υλικό και λειτουργία, και χρησιμοποιήστε το **EXPLODE LAYERS** για να ανοίξουν τα στρώματα. Υπάρχουν τρεις τύποι: HVDC διασύνδεσης, υπεράκτιου αιολικού και τηλεπικοινωνιακό. Τα στρώματα είναι τυπικά και γενικά.',
 'The **Cable** screen shows a 3D cable with cut-away layers. Rotate it with your finger, tap a layer name to see its material and purpose, and use **EXPLODE LAYERS** to pull the layers apart. There are three types: HVDC interconnector, offshore wind array and telecom. The layers are typical and generic.',
 {act:{go:'cable'},more:['t-layers','t-inter']});
K('app-offline','offline, without internet, no wifi, wifi, internet, σύνδεση, χωρίς internet, χωρίς wifi, αυτόνομη, αυτόνομο, χωρίς σύνδεση',
 'Η εφαρμογή είναι πλήρως αυτόνομη: όλα τα δεδομένα, οι εικόνες και οι ταινίες είναι αποθηκευμένα στη συσκευή, οπότε δεν χρειάζεται internet ή wifi. Το ίδιο ισχύει και για αυτόν τον βοηθό.',
 'The app is fully self-contained: all data, images and films are stored on the device, so no internet or wifi is needed. The same goes for this assistant.');
K('app-illustration','real footage, is it real, real photos, animation, simulation, simulated, cgi, is this real, πραγματικό υλικό, αληθινό, αληθινά, είναι αληθινό, προσομοίωση, εικονογράφηση, animation',
 'Οι ταινίες και οι φωτογραφίες των εγκαταστάσεων είναι πραγματικό υλικό της Hellenic Cables. Το **Dive Below**, η **τομή του καλωδίου** και η **Live Earth** είναι εικονογραφήσεις που φτιάχτηκαν για την εφαρμογή: το βάθος, τα ψάρια και ο ROV είναι προσομοίωση και τα στρώματα του καλωδίου είναι τυπικά, όχι ένα συγκεκριμένο προϊόν.',
 'The films and photos of the facilities are real Hellenic Cables material. **Dive Below**, the **cable cut-away** and the **Live Earth** are illustrations created for this app: the depth, the fish and the ROV are simulated and the cable layers are typical, not a specific product.',
 {more:['app-data','app-dive']});
K('app-data','data source, where does the data come from, sources, accurate, reliable, πηγή, πηγές, από πού είναι τα στοιχεία, αξιόπιστα, ακριβή, δημόσια στοιχεία',
 'Τα στοιχεία των έργων και των εγκαταστάσεων βασίζονται σε δημόσια διαθέσιμες πληροφορίες της Hellenic Cables (ιστότοπος, αναφορές και ανακοινώσεις). Οι εικονογραφήσεις, όπως το Dive Below και η τομή καλωδίου, είναι γενικές και όχι πραγματικό υλικό ή συγκεκριμένο προϊόν. Για επίσημη πληροφόρηση επικοινωνήστε με την εταιρεία.',
 'Project and facility data is based on publicly available Hellenic Cables information (website, reports and announcements). Illustrations such as Dive Below and the cable cut-away are generic, not real footage or a specific product. For official information please contact the company.',
 {more:['c-contact']});

/* ------------------------------------------------------------------ Hellenic Cables */
K('c-about','hellenic cables, who is hellenic cables, what is hellenic cables, about hellenic cables, about the company, company, εταιρεία, εταιρια, τι είναι η hellenic cables, ποια είναι η hellenic cables, για την εταιρεία',
 'Η **Hellenic Cables** είναι κορυφαίος πάροχος αξιόπιστων λύσεων καλωδίων, με δέσμευση για ένα βιώσιμο μέλλον. Παράγει καλώδια ισχύος και τηλεπικοινωνιών, υποθαλάσσια και χερσαία, και αναλαμβάνει και έργα «με το κλειδί στο χέρι». Είναι ο τομέας καλωδίων της Cenergy Holdings και έχει ιστορία άνω των 70 ετών.',
 '**Hellenic Cables** is a leading provider of reliable cable solutions, committed to a sustainable future. It makes power and telecom cables, subsea and land, and also delivers turnkey projects. It is the cables segment of Cenergy Holdings, with over 70 years of history.',
 {src:WEB+' · About us',more:['c-numbers','c-plants','c-owner']});
K('c-numbers','numbers, figures, facts, key figures, how many people work, people work there, how big is the company, μέγεθος εταιρείας, how many employees, employees, staff, workforce, markets, investments, αριθμοί, στοιχεία, εργαζόμενοι, υπάλληλοι, προσωπικό, αγορές, επενδύσεις, πόσοι εργαζόμενοι',
 'Η Hellenic Cables σε αριθμούς, σύμφωνα με τον ιστότοπό της: **3.300 εργαζόμενοι**, παραγωγικές μονάδες σε **3 χώρες**, εξαγωγές σε **50 αγορές** παγκοσμίως και **επενδύσεις άνω των 800 εκατ. ευρώ από το 2012**.',
 'Hellenic Cables in numbers, according to its website: **3,300 employees**, manufacturing plants across **3 countries**, exports to **50 markets** worldwide and **more than EUR 800 million of investments since 2012**.',
 {src:WEB+' · About us',more:['c-plants','c-history']});
K('c-plants','plants, factories, factory, production plants, production, where are the factories, where do you make cables, where are cables made, facilities, εγκαταστάσεις, εγκατάσταση, πού φτιάχνετε, πού παράγετε, πού φτιάχνονται, εργοστάσια, εργοστασια, εργοστάσιο, μονάδες, παραγωγή, πού παράγονται, πού φτιάχνονται',
 'Η Hellenic Cables διαθέτει **τέσσερα εργοστάσια καλωδίων**: στη **Θήβα**, στον **Ελαιώνα** και στην **Κόρινθο** (Ελλάδα) και στο **Βουκουρέστι** (Ρουμανία, Icme Ecab). Υπάρχουν επίσης δύο βοηθητικές μονάδες: στα **Οινόφυτα** (μείγματα PVC και ελαστικού) και στο **Blagoevgrad** της Βουλγαρίας (ξύλινες συσκευασίες). Νέο εργοστάσιο μέσης και υψηλής τάσης αναπτύσσεται στη **Βαλτιμόρη** των ΗΠΑ. Δείτε τις λεπτομέρειες στην οθόνη Facilities.',
 'Hellenic Cables has **four cable production plants**: in **Thiva**, **Eleonas** and **Corinth** (Greece) and in **Bucharest** (Romania, Icme Ecab). There are also two auxiliary units: **Oinofyta** (PVC and rubber compounds) and **Blagoevgrad** in Bulgaria (wooden packaging). A new medium- and high-voltage plant is being developed in **Baltimore**, USA. See the details on the Facilities screen.',
 {src:WEB+' · About us',act:{go:'fac'},more:['c-history','c-us']});
K('c-owner','owner, ownership, who owns, parent company, cenergy, viohalco, stock, listed, shares, ιδιοκτησία, ιδιοκτήτης, μητρική, μετοχή, χρηματιστήριο, εισηγμένη, πού ανήκει, σε ποιον ανήκει',
 'Η Hellenic Cables αποτελεί τον τομέα καλωδίων της **Cenergy Holdings S.A.**, η οποία είναι εισηγμένη στο Euronext Βρυξελλών και στο Χρηματιστήριο Αθηνών. Η Cenergy Holdings περιλαμβάνει επίσης την Corinth Pipeworks (χαλύβδινοι σωλήνες) και είναι θυγατρική της **Viohalco**.',
 'Hellenic Cables is the cables segment of **Cenergy Holdings S.A.**, which is listed on Euronext Brussels and the Athens Stock Exchange. Cenergy Holdings also includes Corinth Pipeworks (steel pipes) and is a subsidiary of **Viohalco**.',
 {src:WEB+' · About us, Organization'});
K('c-history','history, founded, founding, when was it founded, years, since when, ιστορία, ιστορια, ιδρύθηκε, πότε ιδρύθηκε, χρόνια, από πότε',
 'Η Hellenic Cables έχει **πάνω από 70 χρόνια εμπειρίας**. Η παραγωγή καλωδίων από τη Viohalco ξεκίνησε το **1950**· η Fulgor ιδρύθηκε το **1957** στον Άγιο Ιωάννη Ρέντη, και η ρουμανική Icme Ecab έχει τις ρίζες της στο **1949**. Οι εγκαταστάσεις της Fulgor μεταφέρθηκαν αργότερα σε ιδιόκτητο οικόπεδο 190 acres στη Σουσάκι της Κορίνθου.',
 'Hellenic Cables has **over 70 years of experience**. Cable manufacturing by Viohalco began in **1950**; Fulgor was established in **1957** in Agios Ioannis Rentis, and the Romanian Icme Ecab traces back to **1949**. Fulgor\'s facilities were later relocated to a company-owned site of 190 acres in Soussaki, Corinth.',
 {src:WEB+' · History',more:['c-timeline','c-plants','c-400kv']});
K('c-timeline','timeline, milestones, key dates, history of fulgor, 1973, 1991, 2011, 2016, χρονολόγιο, ορόσημα, σημαντικές ημερομηνίες, κος καλυμνος, kos kalymnos, κως καλύμνου, siemens',
 'Βασικά ορόσημα της ιστορίας:\n• **1950** — ξεκινά η παραγωγή καλωδίων. **1957** — ιδρύεται η Fulgor.\n• **1972** — μεταφορά στο ιδιόκτητο οικόπεδο της Σουσάκι Κορινθίας.\n• **1973** — η Fulgor ολοκληρώνει τις πρώτες υποθαλάσσιες συνδέσεις (**Κως–Κάλυμνος, Πάρος–Νάξος**) για τη ΔΕΗ.\n• **1980** — καλώδια με μόνωση XLPE. **1991** — με τη Siemens τοποθετούνται **770 km** οπτικών ινών στο Αιγαίο.\n• **1995** — το πρώτο καλώδιο 150 kV για τη ΔΕΗ. **2002** — πατέντες για εργοστασιακές μούφες υποθαλάσσιων καλωδίων.\n• **2003** — το νέο εργοστάσιο στη Θήβα. **2011** — η Hellenic Cables αποκτά το 100% της Fulgor.\n• **2012** — επένδυση ~€60 εκατ. στο εργοστάσιο Κορίνθου. **2016** — η εταιρεία εντάσσεται στη Cenergy Holdings.',
 'Key milestones:\n• **1950** — cable production starts. **1957** — Fulgor is founded.\n• **1972** — move to the owned site in Soussaki, Corinthia.\n• **1973** — Fulgor completes its first subsea links (**Kos–Kalymnos, Paros–Naxos**) for PPC.\n• **1980** — XLPE-insulated cables. **1991** — with Siemens, **770 km** of fibre-optic cable laid across the Aegean.\n• **1995** — first 150 kV cable for PPC. **2002** — patents for factory joints on subsea cables.\n• **2003** — new Thiva plant. **2011** — Hellenic Cables acquires 100% of Fulgor.\n• **2012** — ~EUR 60M investment in the Corinth plant. **2016** — the company becomes part of Cenergy Holdings.',
 {src:WEB+' · History',more:['c-history','c-plants']});
K('c-rdi','floating, floating wind, dynamic cable, dynamic cables, nextfloat, infinite, musica, trieres, hydrogen, umbilical, r&d, rd, research, innovation, project nextfloat, πλωτά, πλωτό, δυναμικά καλώδια, υδρογόνο, έρευνα, καινοτομία',
 'Για τα **πλωτά αιολικά** η Hellenic Cables αναπτύσσει **δυναμικά καλώδια** μέσω εσωτερικής έρευνας και ευρωπαϊκών προγραμμάτων:\n• **NextFloat** — πλωτό πρωτότυπο 6 MW στο Mistral, στη Μεσόγειο (Γαλλία).\n• **INFINITE** — πλωτό σύστημα 4,8 MW σε βάθος 100 m με καινοτόμο **δυναμικό καλώδιο αλουμινίου**.\n• **Trieres** — μελέτη υποβρύχιου καλωδίου 66 kV με ενσωματωμένους σωλήνες για **μεταφορά υδρογόνου και ρεύματος** μαζί.\n• **MUSICA** — πλατφόρμα πολλαπλής χρήσης για μικρά νησιά.',
 'For **floating wind**, Hellenic Cables develops **dynamic cables** through in-house R&D and European programmes:\n• **NextFloat** — a 6 MW floating prototype at the Mistral site in the French Mediterranean.\n• **INFINITE** — a 4.8 MW floating system at 100 m depth with an innovative **aluminium dynamic cable**.\n• **Trieres** — a 66 kV umbilical subsea cable with integrated pipes for **combined hydrogen and power transmission**.\n• **MUSICA** — a multi-use platform for small islands.',
 {src:'Submarine cable systems brochure',more:['c-offshore','t-layers']});
K('c-lab','lab, laboratory, testing, tests, type test, qualification, 500 kv, 600 kv, 450 kv, εργαστήριο, δοκιμές, δοκιμή, πιστοποίηση τύπου',
 'Το εργαστήριο της Hellenic Cables κάνει **δοκιμές ανάπτυξης, τύπου και πιστοποίησης** για συστήματα AC έως **500 kV** και DC έως **±600 kV**. Η εγκατάσταση για δοκιμές σε μεγάλα μήκη υποθαλάσσιων καλωδίων εφαρμόζει έως **450 kV** και δοκιμάζει μήκη έως **60 km** με ονομαστική τάση 220 kV.',
 'The Hellenic Cables lab performs **development, type and qualification tests** for AC cable systems up to **500 kV** and DC systems up to **±600 kV**. A dedicated facility for long subsea lengths can apply up to **450 kV** and test lengths up to **60 km** rated at 220 kV.',
 {src:'Submarine cable systems brochure',more:['c-plants','c-sust']});
K('c-quality','quality, certification, certified, iso, iso 9001, iso 14001, iso 45001, iso 27001, πιστοποιήσεις, πιστοποιημένο, ποιότητα',
 'Όλες οι μονάδες παραγωγής είναι πιστοποιημένες κατά **ISO 9001** (ποιότητα), **ISO 14001** (περιβάλλον) και **ISO 45001** (υγεία και ασφάλεια). Σύμφωνα με το φυλλάδιο υπάρχουν επίσης πιστοποιήσεις **ISO 50001, ISO 22301 και ISO 27001**.',
 'All production facilities are certified to **ISO 9001** (quality), **ISO 14001** (environment) and **ISO 45001** (health and safety). The brochure also lists **ISO 50001, ISO 22301 and ISO 27001**.',
 {src:'Submarine cable systems brochure',more:['c-lab','c-sust']});
K('t-joints','factory joint, factory joints, continuous length, long lengths, without joints, μούφα, μούφες, εργοστασιακή μούφα, συνεχές μήκος, vertically integrated, 3 vessels, τρία πλοία, load out',
 'Τα υποθαλάσσια καλώδια κατασκευάζονται σε **πολύ μεγάλα συνεχή μήκη**, ώστε να χρειάζονται λιγότερες **εργοστασιακές μούφες** — λιγότεροι κίνδυνοι βλαβών και ευκολότερη εγκατάσταση. Το εργοστάσιο Κορίνθου είναι κάθετα ολοκληρωμένο και μπορεί να φορτώνει **3 πλοία ταυτόχρονα**.',
 'Subsea cables are made in **very long continuous lengths**, minimising **factory joints** — fewer risks of faults and easier installation. The Corinth plant is vertically integrated and can **load out 3 vessels simultaneously**.',
 {src:'Submarine cable systems brochure',act:{go:'fac'},more:['c-plants','t-layers']});
K('c-fiber','fiber optic, fibre optic, optical fiber, optical fibre, telecom cable, repeaterless, οπτικές ίνες, οπτική ίνα, τηλεπικοινωνιακά, τηλεπικοινωνίες',
 'Η Hellenic Cables κατασκευάζει **υποθαλάσσια καλώδια οπτικών ινών** για συνδέσεις χωρίς επαναλήπτες, σε σχέδια Light Weight, Single Armoured και Double Armoured, με οπτικό πυρήνα σε σφραγισμένο σωλήνα ανοξείδωτου χάλυβα. Για data centers προσφέρει επίσης χερσαία δίκτυα οπτικών ινών και **πάνελ υψηλής πυκνότητας** (έως 144 ίνες σε 1U).',
 'Hellenic Cables makes **subsea fibre-optic cables** for repeaterless links, in Light Weight, Single Armoured and Double Armoured designs, with an optical core in a sealed stainless-steel tube. For data centres it also offers terrestrial fibre networks and **high-density panels** (up to 144 fibres in 1U).',
 {src:'Submarine and Data Center brochures',more:['c-datacenters','c-products']});
K('c-ai','ai, artificial intelligence, ai era, hyperscale, colocation, τεχνητή νοημοσύνη, υπερκλίμακας',
 'Η άνοδος της **τεχνητής νοημοσύνης** και του cloud αυξάνει ραγδαία την ανάγκη των data centers για ηλεκτρισμό και συνδεσιμότητα. Η Hellenic Cables καλύπτει όλο το οικοσύστημα: **μεταφορά και διανομή ισχύος, υποθαλάσσιες και χερσαίες οπτικές ίνες, δομημένη καλωδίωση** και συνδέσεις ΑΠΕ και BESS, με LCA και ανακυκλωμένα μέταλλα.',
 'The rise of **AI** and cloud is sharply increasing data-centre demand for power and connectivity. Hellenic Cables covers the whole ecosystem: **power transmission and distribution, subsea and terrestrial fibre, structured cabling**, plus renewable and BESS connections, with LCAs and recycled metals.',
 {src:'Data Center Solutions brochure',more:['c-datacenters','c-fiber']});

K('c-400kv','400kv, 400 kv, rio antirrio, rio-antirrio, ρίο αντίρριο, ρίο-αντίρριο, first 400, extra high voltage submarine, πρώτο καλώδιο 400',
 'Στη διασύνδεση **Ρίου–Αντιρρίου** ολοκληρώθηκε η τοποθέτηση καλωδίου **400 kV**. Η Hellenic Cables κατασκεύασε το πρώτο υποθαλάσσιο καλώδιο 400 kV στην Ελλάδα, κάτι που σηματοδότησε την είσοδό της στην παγκόσμια αγορά υποθαλάσσιων καλωδίων υπερυψηλής τάσης.',
 'The cable laying of the **Rio–Antirrio** submarine interconnection with a **400 kV** cable was completed. Hellenic Cables manufactured the first 400 kV submarine cable in Greece, marking its entry into the global market of extra-high-voltage submarine cables.',
 {src:WEB+' · Press release'});
K('c-offshore','offshore power, submarine cables, subsea cables, submarine, offshore, υποθαλάσσια καλώδια, υποθαλασσια, υπεράκτια, υπεραχτια, καλώδια υποθαλάσσια, τι καλώδια κάνετε',
 'Στα υποθαλάσσια καλώδια η Hellenic Cables κατασκευάζει καλώδια **μέσης, υψηλής και υπερυψηλής τάσης**, για εναλλασσόμενο (HVAC) και συνεχές ρεύμα (HVDC) με μόνωση XLPE. Έχουν σχεδιαστεί συστήματα εξαγωγής 220 και 275 kV και έχουν πιστοποιηθεί δυναμικά καλώδια inter-array 66 kV και καλώδια HVDC 320 και 525 kV. Τα προϊόντα προορίζονται για υπεράκτια αιολικά και νησιωτικές/διακρατικές διασυνδέσεις, με πλήρεις υπηρεσίες, από τον σχεδιασμό ως την εγκατάσταση.',
 'In subsea cables Hellenic Cables makes **medium, high and extra-high voltage** cables, for alternating (HVAC) and direct current (HVDC) with XLPE insulation. 220 and 275 kV export cable systems have been designed, and 66 kV dynamic inter-array cables and HVDC 320 and 525 kV cables have been certified. They serve offshore wind farms and island and cross-border interconnections, with full services from design to installation.',
 {src:WEB+' · Offshore power; annual reports',more:['c-turnkey','c-hvdc','c-highlights']});
K('c-hvdc','hvdc, hvdc xlpe, xlpe, extruded insulation, direct current, συνεχές ρεύμα, μόνωση xlpe, υψηλή τάση συνεχούς',
 'Η Hellenic Cables προσφέρει καλώδια **HVDC με μόνωση XLPE**. Η εξωθημένη μόνωση δίνει καλώδια ελαφρύτερα και ευκολότερα στον χειρισμό, που αντέχουν σε υψηλές θερμοκρασίες και ηλεκτρικές καταπονήσεις.',
 'Hellenic Cables offers **HVDC cables with XLPE insulation**. Extruded insulation gives lighter, easier-to-handle cables that can operate at high temperatures and at high electrical stresses.',
 {src:'Submarine cable brochure',more:['t-hvac-hvdc','c-offshore']});
K('c-turnkey','turnkey, epci, installation, install, services, full service, με το κλειδί στο χέρι, κλειδί στο χέρι, εγκατάσταση καλωδίων, υπηρεσίες, τοποθέτηση',
 'Εκτός από την προμήθεια καλωδίων, η Hellenic Cables αναλαμβάνει **έργα «με το κλειδί στο χέρι» (EPCI)**: μελέτη, κατασκευή, μεταφορά, εγκατάσταση, τερματισμό και δοκιμές, συχνά σε κοινοπραξία με εταιρείες θαλάσσιας εγκατάστασης όπως η DEME ή η Van Oord.',
 'Beyond supplying cable, Hellenic Cables delivers **turnkey (EPCI) projects**: design, manufacturing, transport, installation, termination and testing, often in consortium with marine installation companies such as DEME or Van Oord.',
 {src:WEB+' · Offshore power; references',more:['c-highlights']});
K('c-highlights','reference projects, references, major projects, key projects, highlights, flagship, αναφορές, σημαντικά έργα, κυριότερα έργα, γνωστά έργα, παραδείγματα έργων',
 'Ενδεικτικά έργα αναφοράς: **Rampion** (ΗΒ), **Hollandse Kust Zuid** (Ολλανδία), **Seamade** και **Princess Elisabeth Island** (Βέλγιο), **Borkum Riffgrund II** (Γερμανία), **BC-Wind** (Πολωνία), **Coastal Virginia Offshore Wind** και **Silver Run** (ΗΠΑ), και οι διασυνδέσεις **Κρήτης–Πελοποννήσου**, **Κυκλάδων** και **Σκιάθου–Εύβοιας** (Ελλάδα). Ρωτήστε με για οποιοδήποτε από αυτά.',
 'Example reference projects: **Rampion** (UK), **Hollandse Kust Zuid** (Netherlands), **Seamade** and **Princess Elisabeth Island** (Belgium), **Borkum Riffgrund II** (Germany), **BC-Wind** (Poland), **Coastal Virginia Offshore Wind** and **Silver Run** (USA), and the **Crete–Peloponnese**, **Cyclades** and **Skiathos–Evia** interconnections (Greece). Ask me about any of them.',
 {src:WEB+' · References',act:{go:'map'},more:['stats-total']});
K('c-bcwind','bc-wind, bc wind, ocean winds, poland export cable, πολωνία bc-wind',
 'Για το **BC-Wind** της Ocean Winds στην Πολωνία (έως ~390 MW), η Hellenic Cables σε κοινοπραξία με την DEME Offshore θα παραδώσει σύστημα εξαγωγής: περίπου **29 km καλωδίου 275 kV HVAC**, με μελέτη, κατασκευή, μεταφορά, εγκατάσταση, τερματισμό και δοκιμές, καθώς και πακέτο ανταλλακτικών.',
 'For Ocean Winds\' **BC-Wind** project in Poland (up to ~390 MW), Hellenic Cables in consortium with DEME Offshore will deliver the export cable system: approx. **29 km of 275 kV HVAC cable**, covering design, manufacturing, transport, installation, termination and testing, plus a spares package.',
 {src:WEB+' · Press release'});
K('c-borkum','borkum, borkum riffgrund, trianel borkum, dolwin, dolwin gamma, tennet germany, germany export cables',
 'Στο έργο **Borkum Riffgrund II / Trianel Borkum** (Γερμανία) η TenneT ανέθεσε στην Hellenic Cables ένα έργο «με το κλειδί στο χέρι»: προμήθεια, μεταφορά και εγκατάσταση **3 υποθαλάσσιων καλωδίων εξαγωγής 155 kV HVAC**, συνολικού μήκους 22,7 km, που συνδέουν τα υπεράκτια αιολικά με τον υποσταθμό HVDC DolWin Gamma. Ολοκληρώθηκε το 2018, σε βάθος 50 m.',
 'On **Borkum Riffgrund II / Trianel Borkum** (Germany), TenneT awarded Hellenic Cables a turnkey project: supply, transport and installation of **3 submarine 155 kV HVAC export cables**, 22.7 km in total, connecting the offshore wind farms to the DolWin Gamma HVDC substation. Completed in 2018, at a water depth of 50 m.',
 {src:WEB+' · References'});
K('c-elia','princess elisabeth island, elia, belgium island, νησί πριγκίπισσα ελισάβετ',
 'Για το **Princess Elisabeth Island** του Βελγίου, η Hellenic Cables σε κοινοπραξία με την DEME υπέγραψε σύμβαση με την Elia για την παράδοση **τριών συστημάτων εξαγωγής 220 kV συνολικού μήκους 165 km**.',
 'For Belgium\'s **Princess Elisabeth Island**, Hellenic Cables in consortium with DEME signed a contract with Elia to deliver **three 220 kV export cable systems totalling 165 km**.',
 {src:WEB+' · News'});
K('c-us','usa, united states, us market, america, baltimore, hellenic cables america, nema, wcma, ηπα, αμερική, αμερικη, βαλτιμόρη, αμερικανική αγορά',
 'Η Hellenic Cables ενισχύει την παρουσία της στις **ΗΠΑ**: έχει ιδρύσει την Hellenic Cables America Inc., είναι μέλος των NEMA και WCMA και αναπτύσσει νέο εργοστάσιο μέσης και υψηλής τάσης στη **Βαλτιμόρη**. Έργα στις ΗΠΑ περιλαμβάνουν τα Coastal Virginia Offshore Wind, Mayflower Wind και Silver Run Expansion.',
 'Hellenic Cables is strengthening its presence in the **USA**: it has set up Hellenic Cables America Inc., is a member of NEMA and WCMA, and is developing a new medium- and high-voltage plant in **Baltimore**. US projects include Coastal Virginia Offshore Wind, Mayflower Wind and Silver Run Expansion.',
 {src:WEB+' · News',more:['c-plants']});
K('c-sust','sustainability, sustainable, climate, net zero, net-zero, sbti, emissions, carbon, co2, esg, βιωσιμότητα, βιωσιμοτητα, κλίμα, κλιμα, εκπομπές, εκπομπες, ανθρακικό αποτύπωμα, καθαρό μηδέν, περιβάλλον',
 'Η Hellenic Cables δεσμεύεται για **μηδενικές καθαρές εκπομπές έως το 2050**, με στόχους εγκεκριμένους από την πρωτοβουλία Science Based Targets (SBTi), και για **μείωση 50% των εκπομπών Scope 1 και 2 έως το 2030** σε σχέση με το 2020. Το 2026 αναγνωρίστηκε για δεύτερη συνεχή χρονιά στους «Europe\'s Climate Leaders» των Financial Times και Statista, με μείωση εκπομπών Scope 1 και 2 κατά 50,3%, Scope 3 κατά 10,0% και 82% της ηλεκτρικής ενέργειας από ανανεώσιμες πηγές.',
 'Hellenic Cables is committed to **net-zero emissions by 2050**, with targets approved by the Science Based Targets initiative (SBTi), and to a **50% cut in Scope 1 and 2 emissions by 2030** versus 2020. In 2026 it was recognised for the second consecutive year in the Financial Times and Statista "Europe\'s Climate Leaders" list, with Scope 1 and 2 emissions down 50.3%, Scope 3 down 10.0%, and 82% of electricity from renewable sources.',
 {src:WEB+' · Sustainability; press releases',more:['c-circular']});
K('c-circular','circular, recycling, recycle, recycled, reuse, packaging, ecolum, alcoa, aluminium, κυκλική οικονομία, ανακύκλωση, ανακυκλωση, επαναχρησιμοποίηση, χαμηλού αποτυπώματος',
 'Η Hellenic Cables δίνει έμφαση στη **χρήση ανακυκλωμένων υλικών**, στην επαναχρησιμοποίηση της συσκευασίας μεταφοράς καλωδίων (καρούλια) και στον σχεδιασμό ανακυκλώσιμων καλωδίων. Συνεργάζεται με την Alcoa για αλουμίνιο χαμηλού αποτυπώματος άνθρακα (EcoLum).',
 'Hellenic Cables emphasises **using recycled materials**, reusing cable transport packaging (drums) and designing recyclable cables. It works with Alcoa on low-carbon aluminium (EcoLum).',
 {src:WEB+' · Sustainability',more:['c-sust']});
K('c-careers','careers, jobs, job, work with you, apply, hiring, recruitment, vacancy, cv, θέσεις εργασίας, καριέρα, δουλειά, εργασία, αίτηση, βιογραφικό, πρόσληψη, πώς κάνω αίτηση',
 'Για να κάνετε αίτηση: δείτε τις ανοικτές θέσεις στην πύλη καριέρας της εταιρείας (στον ιστότοπο hellenic-cables.com), υποβάλετε αίτηση και δημιουργήστε online λογαριασμό. Το βιογραφικό σας παραμένει στη βάση ταλέντων. Η διαδικασία περιλαμβάνει αξιολόγηση βιογραφικού, προώθηση στον υπεύθυνο πρόσληψης, συνεντεύξεις (online και δια ζώσης) και πρόταση. Οι αξίες της εταιρείας: υπευθυνότητα, ειλικρίνεια, ακεραιότητα, δικαιοσύνη και επαγγελματισμός.',
 'To apply: browse the open positions on the company careers portal (on hellenic-cables.com), submit an application and create an online account. Your CV stays in the talent database. The process covers CV screening, forwarding to the hiring manager, interviews (online and in person) and an offer. The company\'s values: responsibility, honesty, integrity, fairness and professionalism.',
 {src:WEB+' · People & Careers',more:['c-contact']});
K('c-values','values, company values, ethics, culture, principles, people values, αξίες, αξιες, αξίες της εταιρείας, κουλτούρα, αρχές, ηθική, ισότητα, διαφορετικότητα, equal opportunities, diversity',
 'Οι αξίες της Hellenic Cables για τη συμπεριφορά των ανθρώπων της είναι η **υπευθυνότητα, η ειλικρίνεια, η ακεραιότητα, η δικαιοσύνη και ο επαγγελματισμός** απέναντι σε συναδέλφους, πελάτες, συνεργάτες, προμηθευτές και την τοπική κοινότητα. Η εταιρεία λειτουργεί με σεβασμό στα ανθρώπινα δικαιώματα και στη διαφορετικότητα, προσφέρει ίσες ευκαιρίες, δίνει προτεραιότητα σε ασφαλές εργασιακό περιβάλλον και επενδύει στην εκπαίδευση και ανάπτυξη των εργαζομένων.',
 'The values of Hellenic Cables for how its people act are **responsibility, honesty, integrity, fairness and professional behaviour** towards colleagues, customers, partners, suppliers and the local community. The company acts with respect for human rights and diversity, offers equal opportunities, puts a safe workplace first and invests in training and development.',
 {src:WEB+' · People & Careers',more:['c-careers']});
K('c-contact','contact, address, phone, email, head office, headquarters, where is the head office, επικοινωνία, επικοινωνια, διεύθυνση, τηλέφωνο, email, έδρα, κεντρικά γραφεία, πού βρίσκεται η εταιρεία',
 'Έδρα: **Αμαρουσίου–Χαλανδρίου 33, Μαρούσι, 151 25**. Τηλέφωνα: **+30 210 6787 416** και **+30 210 6787 900**. Email: **info@hellenic-cables.com**.',
 'Head office: **Amarousiou–Chalandriou 33, Marousi, 151 25, Greece**. Phone: **+30 210 6787 416** and **+30 210 6787 900**. Email: **info@hellenic-cables.com**.',
 {src:WEB+' · People & Careers'});
K('c-products','products, product range, product portfolio, what do you make, what do you produce, power cables, telecom cables, low voltage, medium voltage, προϊόντα, προιοντα, τι παράγετε, τι φτιάχνετε, χαμηλή τάση, μέση τάση, καλώδια ισχύος',
 'Η Hellenic Cables παράγει **καλώδια ισχύος** (χαμηλής, μέσης, υψηλής και υπερυψηλής τάσης, χερσαία και υποθαλάσσια), **καλώδια τηλεπικοινωνιών και οπτικών ινών**, καλώδια και αγωγούς για κτίρια, καθώς και **μείγματα PVC και ελαστικού**. Εξυπηρετεί ανανεώσιμες πηγές ενέργειας, μεταφορά και διανομή ενέργειας, τηλεπικοινωνίες και δεδομένα, κατασκευές και βιομηχανία.',
 'Hellenic Cables makes **power cables** (low, medium, high and extra-high voltage, land and subsea), **telecom and fibre-optic cables**, building cables and wires, and **PVC and rubber compounds**. It serves renewable energy, power transmission and distribution, telecoms and data, construction and industry.',
 {src:WEB+' · About us; brochures',more:['c-offshore','c-datacenters']});
K('c-datacenters','data center, data centre, data centers, data centres, datacenter, κέντρο δεδομένων, κέντρα δεδομένων, data4, digital realty, grnet, daedalus, microsoft, tiktok, cap ingelec, paralos',
 'Η Hellenic Cables προσφέρει **λύσεις από άκρο σε άκρο για data centers**: υποθαλάσσια και χερσαία καλώδια ΥΤ/ΥΥΤ, καλώδια διανομής ΜΤ και ευέλικτα, πυραντιστατικά καλώδια ΧΤ, καθώς και οπτικές ίνες.\n**Υψηλή τάση:** για το Data Center 1 (DC1) της Data4 στην Αθήνα θα προμηθεύσει **35 km υπόγειων καλωδίων 150 kV HVAC** (κύριος εργολάβος EPC: CAP Ingelec· έργα ΥΤ: Paralos Energy).\n**Χαμηλή και μέση τάση** (μέσω τοπικών συνεργατών): υπερυπολογιστής Δαίδαλος (GRNET, Λαύριο), Data4 DC1 (Αθήνα), Digital Realty (Κορωπί, ATH3 Αθήνα, HER1 Κρήτη), καθώς και data centers στη Σουηδία (Microsoft) και στη Νορβηγία (TikTok).',
 'Hellenic Cables offers **end-to-end solutions for data centers**: HV/EHV subsea and land cables, MV distribution cables and flexible, fire-retardant LV cables, plus fibre optics.\n**High voltage:** for Data4\'s Data Center 1 (DC1) in Athens it will supply **35 km of 150 kV HVAC underground cables** (lead EPC: CAP Ingelec; HV works: Paralos Energy).\n**LV and MV** (through local partners): Daedalus supercomputer (GRNET, Lavrion), Data4 DC1 (Athens), Digital Realty (Koropi, ATH3 Athens, HER1 Crete), and data centers in Sweden (Microsoft) and Norway (TikTok).',
 {src:WEB+' · Data centers; company presentation',more:['c-products']});

/* ------------------------------------------------------------------ cable knowledge */
K('t-layers','layers, what is a cable made of, cable structure, cable construction, parts of a cable, από τι αποτελείται, από τι φτιάχνεται, δομή καλωδίου, στρώματα καλωδίου, κατασκευή καλωδίου, τι έχει μέσα',
 'Ένα υποθαλάσσιο καλώδιο ισχύος αποτελείται, από μέσα προς τα έξω, από: **αγωγό** (χαλκός ή αλουμίνιο, συρματόσχοινο από πολλά σύρματα), **μόνωση** (XLPE ή εμποτισμένο χαρτί), **μεταλλικό περίβλημα** (π.χ. μόλυβδος) ως φραγμό νερού, **επένδυση (bedding)**, **θωράκιση** από γαλβανισμένα χαλύβδινα σύρματα και **εξωτερικό κάλυμμα** από νήματα πολυπροπυλενίου. Δείτε το σε 3D στην οθόνη Cable.',
 'A subsea power cable is made of, from the inside out: a **conductor** (copper or aluminium, stranded from many wires), **insulation** (XLPE or impregnated paper), a **metallic sheath** (e.g. lead) as a water barrier, **bedding**, **armour** of galvanised steel wires and an **outer serving** of polypropylene yarn. See it in 3D on the Cable screen.',
 {act:{go:'cable'},more:['t-armour','t-xlpe']});
K('t-armour','armour, armor, armour wires, steel wires, θωράκιση, θωρακιση, χαλύβδινα σύρματα, σύρματα θωράκισης',
 'Η **θωράκιση** αποτελείται από γαλβανισμένα χαλύβδινα σύρματα τυλιγμένα ελικοειδώς γύρω από το καλώδιο. Αναλαμβάνει την τάση κατά την τοποθέτηση και την ανάσυρση και προστατεύει το καλώδιο από άγκυρες και αλιευτικά εργαλεία.',
 'The **armour** is made of galvanised steel wires wound helically around the cable. It carries the tension during laying and recovery and protects the cable from anchors and fishing gear.',
 {more:['t-layers']});
K('t-xlpe','xlpe, insulation, μόνωση, μονωση, cross-linked polyethylene, πολυαιθυλένιο',
 'Η **μόνωση** είναι το παχύ διηλεκτρικό στρώμα που κρατά την υψηλή τάση μέσα στον αγωγό. Συνήθως είναι **XLPE** (πολυαιθυλένιο με διασταυρούμενους δεσμούς), μια εξωθημένη μόνωση που αντέχει υψηλές θερμοκρασίες και ηλεκτρικές καταπονήσεις.',
 'The **insulation** is the thick dielectric layer that keeps the high voltage inside the conductor. It is typically **XLPE** (cross-linked polyethylene), an extruded insulation that withstands high temperatures and electrical stress.',
 {more:['c-hvdc','t-layers']});
K('t-hvac-hvdc','hvac, hvac vs hvdc, ac or dc, difference between hvac and hvdc, εναλλασσόμενο, διαφορά hvac hvdc, ac dc, πότε hvdc, εναλλασσόμενο ή συνεχές',
 'Στο **HVAC** (εναλλασσόμενο ρεύμα) το σύστημα είναι απλούστερο και συνήθως οικονομικότερο για μικρές και μεσαίες αποστάσεις. Στο **HVDC** (συνεχές ρεύμα) οι απώλειες είναι μικρότερες και δεν υπάρχει περιορισμός μήκους από το χωρητικό ρεύμα, γι\' αυτό προτιμάται σε μεγάλες αποστάσεις και μεγάλη ισχύ, με πιο ακριβούς μετατροπείς στα άκρα.',
 '**HVAC** (alternating current) is simpler and usually cheaper over short and medium distances. **HVDC** (direct current) has lower losses and no length limit from capacitive current, so it is preferred for long distances and large power, with more expensive converters at the ends.',
 {more:['c-hvdc']});
K('t-export-array','export cable, inter-array, inter array, array cable, difference between export and array, καλώδιο εξαγωγής, εσωτερικό δίκτυο, inter-array καλώδιο',
 'Τα **καλώδια inter-array** (π.χ. 66 kV) συνδέουν τις ανεμογεννήτριες μεταξύ τους και με τον υπεράκτιο υποσταθμό. Τα **καλώδια εξαγωγής (export)** μεταφέρουν την παραγόμενη ισχύ από τον υποσταθμό στη στεριά, σε υψηλότερη τάση (π.χ. 150–275 kV).',
 '**Inter-array cables** (e.g. 66 kV) connect the wind turbines to each other and to the offshore substation. **Export cables** carry the generated power from the substation to shore, at a higher voltage (e.g. 150–275 kV).',
 {act:{go:'cable',kind:'wind'},actLabel:{el:'Δείτε το καλώδιο αιολικού',en:'See the wind array cable'},more:['t-layers']});
K('t-inter','interconnector, interconnection, interconnections, διασύνδεση, διασυνδέσεις, νησιά, island, hvdc interconnector',
 'Οι **διασυνδέσεις** είναι καλώδια που συνδέουν ηλεκτρικά δίκτυα, π.χ. νησιά με την ηπειρωτική χώρα ή δύο χώρες μεταξύ τους. Έτσι μεταφέρεται ενέργεια, αυξάνεται η ασφάλεια τροφοδοσίας και ενσωματώνονται περισσότερες ανανεώσιμες πηγές. Στην εφαρμογή σημειώνονται με **κεχριμπαρί** χρώμα.',
 '**Interconnectors** are cables that link electricity grids, for example islands to the mainland or two countries to each other. They move energy, improve security of supply and allow more renewables. In the app they are shown in **amber**.',
 {act:{go:'cable',kind:'inter'},actLabel:{el:'Δείτε το καλώδιο διασύνδεσης',en:'See the interconnector cable'},more:['c-highlights']});
K('t-depth','how deep, depth, deepest, maximum depth, water depth, βάθος, βαθος, πόσο βαθιά, μέγιστο βάθος',
 'Το βάθος εξαρτάται από το έργο. Στη διασύνδεση **Κρήτης–Πελοποννήσου** το καλώδιο φτάνει σε βάθη έως **1.000 m**, ενώ σε αρκετά υπεράκτια αιολικά αναφοράς είναι περίπου 50 m. Το βάθος που εμφανίζεται στο Dive Below είναι προσομοίωση.',
 'Depth depends on the project. On the **Crete–Peloponnese** interconnection the cable reaches depths of up to **1,000 m**, while several offshore wind reference projects are around 50 m. The depth in Dive Below is simulated.',
 {src:WEB+' · References'});
K('t-longest','longest, biggest, largest project, longest project, μεγαλύτερο έργο, μεγαλύτερο μήκος, πιο μεγάλο έργο',
 'Για ακριβή στοιχεία δείτε τον World map: κάθε έργο εμφανίζει το μήκος του. Από τα έργα αναφοράς, το **Dogger Bank** (ΗΒ) αναφέρεται με περίπου 650 km καλωδίων 66 kV inter-array.',
 'For exact figures see the World map: every project shows its length. Among the reference projects, **Dogger Bank** (UK) is quoted at about 650 km of 66 kV inter-array cable.',
 {src:'Submarine cable brochure',act:{go:'map'}});
