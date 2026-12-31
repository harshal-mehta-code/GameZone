"""Makes src/downstroke/words.js: python3 tools/downstroke_words.py <folder>
The folder holds the unpacked npm packages subtlex-word-frequencies, an-array-of-english-words and badwords-list.
Keeps common words that are in the dictionary, drops rude or grim ones, then keeps the largest set linked one letter at a time."""
import json, re, sys
d = sys.argv[1]
fr = {}
for w in json.load(open(f'{d}/subtlex-word-frequencies/package/index.json')):
    if w['word'].islower(): fr[w['word']] = fr.get(w['word'], 0) + w['count']
known = set(json.load(open(f'{d}/an-array-of-english-words/package/index.json')))
bad = set(re.findall(r"[a-z]+", open(f'{d}/badwords-list/package/dist/array.js').read()))
bad |= set('''rape raped raper rapes nazi nazis slut sluts whore fag fags dyke dykes homo homos lesbo spic spics coon coons gook gooks kike kikes chink chinks tard retard porn porno boob boobs tit tits titty teat teats nude nudes anal anus arse arses bum bums butt butts crap craps damn damns darn piss pissy poop poops pee pees peed fart farts turd turds dick dicks cock cocks cunt cunts prick pricks bitch bitchy whores screw screws hump humps horny sexy sex sexed sexes suck sucks sucky lust lusts perv pervs hooch dope doped dopey weed meth coke heroin crack kill kills killed slay slays slain dead death die dies died dying dyer corpse grave hang hangs hung noose gore gory bomb bombs shot shots shoot gun guns knife stab stabs blood hell hells satan devil jew jews jap japs gyp gypsy negro negra paki paddy wop wops injun squaw midget fatso fatty fats lame lamed idiot moron dumb dummy spaz slave slaves nuke nuked shag shagged bang bangs bong bongs pimp pimps hooker hoe hoes ho hos tramp skank tart tarts hag hags crone beaver pussy pecker wanker wank tosser bugger bloody bonk snatch rump rumps cum jizz semen sperm womb vulva penis testy balls ball nuts naked strip strips booze boozy drunk drunks crackers cooter knob knobs boner groin crotch ass asses asshole jerk jerks hick hicks redneck cult cults abuse abort hung lynch torture tumor cancer aids leper gimp gimps cripple'''.split())
keep_ok = set('ball balls'.split()); bad -= keep_ok
drop = set('''mm hmm hm uh huh um umm ah aha ahh oh ooh ow er erm eh hey yo yay nah aw aww ay aye shh ssh psst pst brr grr tsk phew whoa wow gee gosh duh ugh yep yup nope hon hun mon les des del las los sic id est et al ma pa da ya ye na la lo re mi fa ti ne op ex em en un ha hah hee heh ho hup hut jo ja oi ono ooh sha sir sol tho til vee vet wo yah yeh yer yo sis bro bros gal sans dis mos tet nam pas ens els mas ars tis ops doc docs mos ere eds eta feh fer goa har hic hin hon ich ick jus kaf kas koi lar lat lev lex lin mac mel mem mho mig mis mor mun mut nus oba oes ohs oke oms ors ort oud pam pht pia pom psi pul qat qis rec rho rin sal sau sec sen ser sim suk suq syn tao tas tav taw teg tel tew tod tui tut tux ump uns urb urd uta uts vac vav vaw vig vis voe wis wos wot wud wyn xis yag yar yaw yid yin yob yod yok yom yon yuk zas zax zek zep zin zoa hist sri carl jake mike nick jack bobby jimmy billy tommy harry jerry benny kelly penny molly sally polly teddy eddy randy marge chuck honky latex bowel brats moans ain mam puss booty scum hoo doo bein takin cos homey frat thug gay con nerd huns whos dunno gonna wanna goin doin comin'''.split()) - set('sir vet ex tux hut sec doc penny jerky jolly chuck jack'.split())
out = {}
for n, least in ((3, 150), (4, 130), (5, 70)):
    W = {w for w in fr if len(w) == n and w.isalpha() and w in known and w not in bad and w not in drop and fr[w] >= least}
    near = lambda w: [v for i in range(n) for c in 'abcdefghijklmnopqrstuvwxyz' for v in [w[:i] + c + w[i + 1:]] if v != w and v in W]
    seen, best = set(), []
    for w in sorted(W):
        if w in seen: continue
        q = [w]; seen.add(w)
        for a in q:
            for b in near(a):
                if b not in seen: seen.add(b); q.append(b)
        if len(q) > len(best): best = q
    out[n] = sorted(best); print(n, len(W), len(best), file=sys.stderr)
open('src/downstroke/words.js', 'w').write('/** Made by tools/downstroke_words.py. Common words, each one letter away from another. */\nexport const WORDS = {\n' + ''.join(f"  {n}: '{' '.join(w)}'.split(' '),\n" for n, w in out.items()) + '};\n')
