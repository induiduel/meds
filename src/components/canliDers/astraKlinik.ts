import type { Satir } from './astraModel';

// Her kayıt yalnız kendi sürümündeki bölümde geçerlidir. Özel alt başlık, seçilen
// cümledeki kavramla eşleştiğinde bölümün genel açıklamasından önce gösterilir.
type DersNotu = [soru: string, temel: string, surec: string, sonuc: string, odak?: RegExp, paragraf?: RegExp];
type Notlar = Record<string, DersNotu[]>;

const lipid: Notlar = {
'Dislipidemi tedavisinin klinik hedefleri': [
['Kan yağları yüksek olduğunda hangi riski izliyoruz?', 'Kolesterol ve trigliserit kanda lipoprotein denen parçacıklar içinde taşınır. Bir tahlildeki LDL ve trigliserit değerleri bu taşımanın farklı yönlerini gösterir.', 'LDL parçacıkları damar duvarına kolesterol taşıyabilir. Bu yük uzun süre yüksek kaldığında plak gelişimi önem kazanır.', 'Trigliserit çok yükseldiğinde pankreas iltihabı da gündeme gelir. Tedavinin amacını anlayabilmek için önce hangi değerin yükseldiğini belirle.']],
'Damar duvarında plak oluşumu ve akut koroner olaylar': [
['Bir plak kalbin kanlanmasını nasıl aniden bozabilir?', 'Damarın içinden kanın geçtiği boşluğa lümen denir. Duvarın içinde büyüyen plak bu boşluğu zamanla daraltır.', 'Plak yüzeyi bozulduğunda orada bir pıhtı gelişebilir. Pıhtı, damarda kalan açıklığı kısa sürede kapatabilir.', 'Bu yüzden plağın ne kadar yer kapladığı ve yüzeyinin ne kadar kararlı olduğu ayrı bilgiler verir. Ani tıkanmayı açıklayan basamak pıhtı oluşumudur.'],
['Köpük hücresi nereden gelir?', 'LDL damar duvarında kimyasal değişime uğrayabilir. Serbest radikallerin yol açtığı bu değişime oksidasyon denir.', 'Makrofajlar değişmiş parçacıkları içine alır. Yağ hücrenin içinde küçük damlacıklar halinde birikir.', 'Bu damlacıklar makrofaja mikroskopta köpüklü görünüm verir. Köpük hücresi, lipid yüklenmiş bu hücrenin adıdır.',/kopuk|makrofaj|radikal|oksid|oksit/]],
'HDL ve damar işlevini etkileyen riskler': [
['HDL kolesterolü hangi yönde taşır?', 'Damar duvarındaki hücrelerde biriken kolesterolün bir bölümü hücre dışına çıkarılabilir. HDL bu kolesterolü kabul eder.', 'HDL ile başlayan taşıma kolesterolün karaciğere dönüşüne katkı sağlar. Ters kolesterol taşınması ifadesindeki yön, dokudan karaciğere doğrudur.', 'HDL değerini yorumlarken damar duvarını etkileyen diğer riskleri de hesaba katmak gerekir. Tek bir kan değeri damar işlevinin tamamını göstermez.']],
'Bağırsaktan ve karaciğerden trigliserit taşınması': [
['Şilomikron ve VLDL neden aynı enzimle karşılaşır?', 'Bağırsak, besinlerden gelen trigliseritleri şilomikronlara paketler. Karaciğer ise dolaşıma verdiği trigliseritleri VLDL ile taşır.', 'Her iki parçacık da dokuların kılcal damarlarından geçer. Burada lipoprotein lipaz (LPL) trigliseritleri parçalayarak yağ asitlerini serbestleştirir.', 'Dokular yağ asitlerini alabilir. Parçacık ise yükünün bir bölümünü kaybederek dolaşımda daha küçük bir kalıntıya dönüşür.']],
'Trigliserit azalırken LDL neden artabilir?': [
['Trigliserit kaybı nasıl LDL oluşumuna yol açar?', 'Karaciğerden çıkan VLDL, trigliseritten zengin bir parçacıktır. Dokulara yağ asidi bıraktıkça içindeki trigliserit azalır.', 'Geriye IDL denen ara parçacık kalır. Karaciğer bu parçacıkların bir kısmını alır. Dolaşımda kalanların bir bölümü daha da küçülerek LDL’ye dönüşür.', 'Böylece trigliserit azalırken LDL oluşumu sürebilir. Kanda ölçülen LDL düzeyi, oluşan LDL ile temizlenen LDL arasındaki dengeye bağlıdır.'],
['Hücre dışarıdan aldığı kolesterolü nasıl dengeler?', 'LDL, hücre yüzeyindeki reseptörüne tutunur. Zar bu parçacığı çevreleyip hücre içine taşır. Bu işleme endositoz denir.', 'Parçacıktan açığa çıkan kolesterol, hücrenin kullanabileceği kolesterol miktarını artırır. Hücrenin kendisinin üretmesi gereken miktar azalır.', 'Dolayısıyla hücre içindeki kolesterol ile kandaki LDL farklı yerlerde ölçülür. Hücre LDL aldıkça dolaşımda kalan LDL azalır.',/reseptor|hucre|sentez|reduktaz|endositoz/]],
'Lipoprotein (a) ve pıhtının çözülmesi': [
['Lp(a) pıhtının çözülmesini neden etkileyebilir?', 'Lp(a), LDL benzeri bir parçacığa apolipoprotein(a) bağlanmasıyla oluşur. Buradaki küçük a, parçacığa eklenen proteini belirtir.', 'Bu protein, pıhtının parçalanmasında rol alan plazminojene yapısal olarak benzer. Benzerlik, plazminojenin görevini yerine getirmesini zorlaştırabilir.', 'Damar duvarında lipid birikimi ile oluşmuş pıhtının çözülmesi iki ayrı süreçtir. Lp(a) anlatılırken bu iki sürecin birlikte anılmasının nedeni budur.']],
'HDL ile kolesterolün karaciğere dönüşü': [
['Serbest kolesterol HDL’nin içine nasıl yerleşir?', 'Hücre zarındaki ABCA1 taşıyıcısı kolesterolün hücreden çıkışına yardım eder. Küçük bir HDL parçacığı bu serbest kolesterolü yüzeyine alır.', 'LCAT enzimi kolesterole bir yağ asidi ekler. Oluşan kolesterol esteri parçacığın yağdan zengin iç kısmına geçer.', 'Yüzeyde yeni kolesterol için yer açılır. Böylece HDL dokulardan kolesterol almayı sürdürebilir ve karaciğere dönüşüne katkı sağlar.']],
'Kan yağları ve kalp hastalığı riski': [
['Aynı LDL değeri neden herkeste aynı anlamı taşımaz?', 'LDL ölçümü kanda taşınan kolesterol hakkında bilgi verir. Damar duvarının yıllar boyunca karşılaştığı bütün etkileri tek başına göstermez.', 'Kan basıncı ve diğer damar riskleri de değerlendirmeye katılır. Önceden damar hastalığı bulunması, korunmak istenen olayın tekrarlama olasılığını da gündeme getirir.', 'Bu nedenle bir sınır değer gördüğünde önce o değerin hangi risk grubuna ait olduğunu belirle.']],
'Primer hipertrigliseridemide tedavinin amacı': [
['Trigliserit çok yükseldiğinde neden pankreas önem kazanır?', 'Trigliseritler dolaşımda özellikle şilomikron ve VLDL içinde bulunur. Üretim artarsa veya temizlenme yavaşlarsa bu yük yükselir.', 'Ağır hipertrigliseridemi akut pankreatit gelişme riskini artırır. Pankreatit pankreasın iltihaplanmasıdır.', 'Bu tabloda trigliseridi düşürmenin yakın hedefi pankreatiti önlemektir. Uzun vadeli damar riski ayrıca değerlendirilir.']],
'Metabolik sendromda insülin direnci': [
['Metabolik sendromda kan yağları hangi bulgularla birlikte değişir?', 'İnsülin direnci, dokuların insüline verdiği yanıtın azalmasıdır. Vücut aynı metabolik etkiyi sağlamak için daha fazla insüline ihtiyaç duyabilir.', 'Trigliserit yüksekliğine düşük HDL, karın çevresinde yağlanma ve yüksek tansiyon eşlik edebilir. Bulguların aynı kişide toplanması metabolik sendromu düşündürür.', 'Bu kümeyi tanımak damar riskini değerlendirmeye yardım eder. Trigliserit çok yükselmişse pankreatit riski ayrıca önem kazanır.']],
'Ailesel şilomikronemi': [
['Açlıkta şilomikron görülmesi ne anlatır?', 'Şilomikronlar yemekle alınan yağları taşır. Yeni besin girişi durduğunda mevcut parçacıkların yükü zamanla boşalır.', 'LPL sistemi yeterince çalışmazsa trigliseritler parçalanamaz. Şilomikronlar açlıkta bile dolaşımda kalır.', 'Bu yüzden örneğin ne zaman alındığı önemlidir. Yemek sonrasındaki artışla açlıkta süren birikimin açıklaması farklıdır.']],
'Ailesel hipertrigliseridemi': [
['Trigliserit yüksekliği tek bir enzim kusurunu gösterir mi?', 'Kanda ölçülen trigliserit birkaç tür parçacığın taşıdığı toplam yükü yansıtır.', 'Ailesel hipertrigliseridemide farklı kalıtsal etkenler benzer sonuç verebilir. VLDL artışı önemli bir ipucudur.', 'Tek ölçümden LPL eksikliği sonucuna gitmek bu nedenle yanıltıcıdır. Hangi parçacığın biriktiği ve eşlik eden lipid değişiklikleri de önemlidir.']],
'Ailesel kombine hiperlipoproteinemi': [
['Kombine bozuklukta hangi değerler değişebilir?', 'VLDL ağırlıklı olarak trigliserit, LDL ise kolesterol taşır. Bu yüzden hangi parçacığın arttığı tahlilin görünümünü değiştirir.', 'Aynı ailesel bozuklukta yalnız VLDL, yalnız LDL veya ikisi birlikte yükselebilir.', 'Kombine sözcüğü bu çeşitliliği anlatır. Her ölçümde iki değerin birden yüksek olmasını beklemek bazı olguların gözden kaçmasına yol açar.']],
'Ailesel disbetalipoproteinemi': [
['LDL düşükken kolesterol nasıl yüksek olabilir?', 'Trigliseritini bırakmış şilomikron ve VLDL kalıntıları hâlâ kolesterol taşır. Karaciğer bunları tanıyıp kandan uzaklaştırır.', 'Bu hastalıkta kolesterol esterlerinden zengin kalıntılar dolaşımda birikir. Böylece trigliseritle birlikte toplam kolesterol de yükselir.', 'Toplam kolesterolün bir bölümü kalıntılardan geldiği için LDL düşük ölçülse bile damar açısından riskli bir yük bulunabilir.']],
'Ailesel hiperkolesterolemide LDL reseptör eksikliği': [
['Reseptör eksikliği LDL’yi neden yükseltir?', 'Karaciğer, hücre yüzeyindeki LDL reseptörleriyle dolaşımdan parçacık toplar. Her işlevsel reseptör bu temizliğe katkı sağlar.', 'Reseptör sayısı veya işlevi azalırsa aynı sürede daha az LDL alınır. Üretim aynı kalsa bile kanda LDL birikmeye başlar.', 'Kusur ağırlaştıkça birikim daha erken belirginleşebilir. Erken damar hastalığı ve tendonlarda kolesterol birikimi bu sürecin sonuçlarıdır.']],
'Apo B-100 bağlanma bozukluğu': [
['Reseptör sağlamken LDL neden hücreye giremez?', 'LDL’nin yüzeyindeki Apo B-100, reseptörün tanıdığı protein bölümüdür. Reseptöre tutunan bu yapıya ligand denir.', 'Apo B-100’ün bağlanma bölgesi bozulursa LDL yüzeydeki reseptöre yeterince tutunamaz. Böylece hücre içine alınması da azalır.', 'Kan LDL’si yükselir. Burada kusur hücrenin yüzeyinde değil, dolaşımdaki LDL parçacığının taşıdığı proteindedir.']],
'İlaçların etki yerleri ve LDL alımı': [
['Bağırsakta ve karaciğerde çalışan ilaçlar nasıl aynı sonuca ulaşır?', 'Reçineler bağırsakta safra asitlerinin geri emilimini azaltır. Karaciğer kaybı karşılamak için daha fazla kolesterol kullanır.', 'Statinler ise karaciğerde yeni kolesterol yapımını azaltır. İki yolda da karaciğer hücresinin kullanabildiği kolesterol azalır.', 'Hücre daha fazla LDL reseptörü oluşturarak kandan kolesterol almaya yönelir. Sonuç, dolaşımdaki LDL’nin azalmasıdır.']],
'PCSK9 ve LDL reseptörünün yıkımı': [
['PCSK9 artınca neden daha az LDL temizlenir?', 'LDL’yi içeri alan reseptör normalde hücre yüzeyine geri dönüp yeni bir parçacık yakalayabilir.', 'PCSK9 reseptöre bağlandığında reseptör yıkıma yönelir. Yüzeye dönebilen reseptör sayısı azalır.', 'Karaciğer daha az LDL yakalar. PCSK9 işlevini artıran bir değişiklik bu nedenle kandaki LDL’nin yükselmesine yol açabilir.']],
'Lipoprotein(a) yüksekliği ve damar riski': [
['Lp(a) ölçümü hangi ek bilgiyi verir?', 'Lp(a), yapısında LDL benzeri bir bölüm ve ona bağlı Apo(a) taşıyan bir parçacıktır.', 'LDL benzeri bölüm damarda kolesterol birikimiyle, Apo(a) ise plazminojenle benzerliği nedeniyle pıhtının çözülmesiyle ilişkilidir.', 'Bu iki özellik, erken damar hastalığı değerlendirilirken Lp(a) yüksekliğinin neden ayrıca ele alındığını açıklar.']],
'Kolesterol ester depolama hastalığı': [
['Kolesterol hücreye girdiği halde neden birikir?', 'Hücre içine alınan kolesterol esterleri lizozomda parçalanır. Bu işlem kullanılabilir serbest kolesterol açığa çıkarır.', 'Lizozomal asit lipaz yeterince çalışmazsa esterlerin parçalanması aksar. Parçalanamayan yağlar hücre içinde depolanır.', 'Karaciğerde biriken yük organın büyümesine katkıda bulunur. Böylece damar bulgularına karaciğer büyümesi de eşlik edebilir.']],
'Fitosterolemi ve ölçüm yanılgısı': [
['Bitkisel steroller neden kolesterolle karışır?', 'Bitkisel steroller yapıca kolesterole benzer. Normalde bağırsak hücresine girenlerin büyük bölümü geri taşınır.', 'Geri taşıma bozulduğunda bitkisel steroller vücutta birikir. Bazı ölçüm yöntemleri bu benzer molekülleri birbirinden ayıramaz.', 'Bu yüzden yüksek ölçümün hangi sterollerden kaynaklandığı önemlidir. Ezetimib bağırsaktan sterol girişini azaltarak birikimin başlangıç basamağını etkiler.']],
'HDL düzeyi ve erken damar hastalığı': [
['Çok düşük HDL hangi kalıtsal bozuklukları düşündürür?', 'HDL, dokulardan karaciğere kolesterol taşınmasına katkıda bulunur. HDL miktarı çok azaldığında bu taşımada görev alan süreçler incelenir.', 'İleri derecede düşük HDL, Tangier hastalığında veya LCAT eksikliğinde görülebilir. LCAT, HDL’nin aldığı kolesterolün esterleşmesini sağlayan enzimdir.', 'Ailesel hipoalfalipoproteinemi daha sık görülen bir düşük HDL nedenidir. Düşük HDL ile erken damar hastalığı arasındaki ilişki bu tabloda da önemlidir.']],
'İkincil nedenlerin araştırılması': [
['İkincil dislipidemi ne anlama gelir?', 'Kan yağlarındaki değişiklik bazen başka bir hastalığın veya kullanılan bir ilacın etkisiyle gelişir. Buna ikincil dislipidemi denir.', 'Altta yatan etken, yağların yapımını ya da dolaşımdan uzaklaştırılmasını değiştirebilir.', 'Yüksek değerin ne zaman başladığı ve eşlik eden durumlar bu nedenle önemlidir. Nedeni belirlemek tedavinin hangi basamağa yöneltileceğini değiştirir.']],
'Diyetin yeri ve ilaç gereken durumlar': [
['Beslenmenin etkisi neden kişiden kişiye değişir?', 'Kandaki kolesterolün bir bölümü bağırsaktan emilir. Vücut ayrıca kendi kolesterolünü üretir ve parçacıkları kandan temizler.', 'Beslenme değişikliği bu yükü azaltabilir. LDL’nin temizlenmesinde belirgin kalıtsal bir sorun varsa bu etki tek başına yetersiz kalabilir.', 'İlaç gereksinimi değerlendirilirken başlangıçtaki yük, elde edilen düşüş ve damar riski birlikte ele alınır.']],
'Trigliserit yüksekliğinde besin seçimi': [
['Yağ dışında hangi besinler trigliseridi etkiler?', 'Bağırsak besin yağlarını şilomikronlarla taşır. Karaciğer ise aldığı fazla enerjiyi trigliseride dönüştürüp VLDL ile kana verebilir.', 'Bu nedenle karbonhidrat ve alkol alımı da trigliserit yükünü etkileyebilir. Baskın parçacık değiştikçe beslenmede önem kazanan kaynak da değişir.', 'Şilomikron birikiminde besin yağını, VLDL artışında ise karaciğere gelen enerji yükünü izlemek konuyu anlaşılır kılar.']],
'Hiperlipidemide ilaç tedavisine başlama kararı': [
['İlaç kararı verilirken önce ne belirlenir?', 'İlk adım hangi lipidin yükseldiğini ve bu yüksekliğin hangi riski taşıdığını belirlemektir.', 'LDL yüksekliğinde damar hastalığı riski, ağır trigliserit yüksekliğinde ise pankreatit riski öne çıkar. Beslenme değişikliğinin ne kadar etkili olduğu da değerlendirilir.', 'Bu nedenle derste geçen bir eşik ancak ilgili hasta grubu, lipid türü ve tedavi hedefiyle birlikte anlam kazanır.']],
'Statinler ve damar üzerindeki etkileri': [
['Statinin damar duvarına etkisi neden önemlidir?', 'Aterosklerotik plağın bulunduğu bölgede iltihap ve oksidatif stres, yüzeyinin kararlılığını etkiler.', 'Statinlerle LDL düşerken damar duvarındaki bu süreçler de hafifleyebilir. Plağın yüzeyi bozulmaya karşı daha dayanıklı hale gelir.', 'Plağın kararlı hale gelmesi, yüzey bozulmasıyla başlayan pıhtılaşma riskinin azalmasına katkı sağlar. Bu etkiyi anlamak için yalnızca plağın çapına bakmak yetersiz kalır.']],
'Statinlerin etkinleşmesi ve vücutta kalış süresi': [
['Bir statinin ön ilaç olması ne demektir?', 'Ön ilaç, hedef enzimi baskılayacak etkin biçimine vücutta dönüştürülen maddedir. Lovastatin ve simvastatin lakton biçiminde alınır.', 'Lakton halkasının açılmasıyla etkin asit biçimi oluşur. HMG-KoA redüktaza etki eden bölüm bu dönüşümden sonra hazır hale gelir.', 'Etkinleşme ilacın hangi biçimde çalıştığını, yarı ömür ise kandaki düzeyinin ne hızla azaldığını açıklar.'],
['Emilim ile ilk geçiş neden ayrı basamaklardır?', 'Ağızdan alınan ilacın bağırsak duvarını aşması emilimdir. Emilen ilaç genel dolaşıma ulaşmadan önce karaciğerden geçer.', 'Karaciğer dozun bir bölümünü ilk geçiş sırasında alabilir. Bu nedenle emilen miktarla genel dolaşıma ulaşan miktar farklı olabilir.', 'Statinlerin temel etki yeri karaciğerdir. Genel dolaşımdaki düzey, ilacın karaciğerdeki etkisini tek başına ölçmez.',/emil|gecis|biyoyararlan|kan[ad]|plazma/]],
'Karaciğer kandaki LDL düzeyini nasıl düşürür?': [
['Karaciğerde kolesterol sentezi azalınca kandaki LDL neden düşer?', 'Statin, karaciğerde kolesterol üretiminde çalışan HMG-KoA redüktazı baskılar. İlk değişiklik karaciğer hücresinin içinde gerçekleşir.', 'Hücre azalan kolesterolü karşılamak için yüzeyindeki LDL reseptörlerini artırır. Bu reseptörler dolaşımdaki LDL parçacıklarını tutup içeri alır.', 'Aynı sürede kandaki LDL’nin daha büyük bir bölümü temizlenir. Derste geçen fraksiyonel katabolizma hızı bu oranı ifade eder.']],
'Statin tedavisinde ilaç seçimi ve kullanım zamanı': [
['İlacın etki süresi ile gece arasındaki bağlantı nedir?', 'Karaciğerde kolesterol yapımı gece belirginleşir. Enzimi baskılayan ilacın bu sırada hâlâ etkili olması önemlidir.', 'Kısa yarı ömürlü bir statinin kandaki düzeyi daha hızlı azalır. Uzun yarı ömürlü statinin etkisi ise daha uzun bir zaman aralığını kapsar.', 'Alım saatine ilişkin farkı açıklayan nokta budur. Yemekle ilgili bilgi ise ilacın emilimine ve kullanılan ürüne bağlıdır.']],
'Statinlerde doz ve etki gücü': [
['Aynı miligram neden aynı LDL düşüşünü sağlamaz?', 'Miligram alınan etkin maddenin kütlesini gösterir. Etki gücü ise belirli bir yanıtı elde etmek için ne kadar madde gerektiğini anlatır.', 'Farklı statinler aynı enzimi baskılasa da aynı miktarda verildiklerinde LDL’yi farklı ölçüde düşürebilir.', 'Karşılaştırırken önce hedeflenen LDL düşüşünü sabit tut. Bu etkiyi sağlayan miktarlar ile yüksek dozda artabilen kas toksisitesini ayrı değerlendir.']],
'Statin tedavisinde güvenlik izlemi': [
['Kas yakınması ile kas hasarı nasıl ayrılır?', 'Kas ağrısı kişinin hissettiği bir belirtidir. Kas hücresi zedelendiğinde ise hücre içindeki kreatin kinaz enzimi kana geçebilir.', 'Bu nedenle kas yakınmasının niteliği ve enzim düzeyi birlikte değerlendirilir. İlaç düzeyini artıran etkileşimler kas hasarı riskini de artırabilir.', 'Miyopati kas hastalığı anlamına gelir. Rabdomiyoliz, kas dokusunun ağır biçimde yıkıldığı tablodur.'],
['Kan şekeri ve karaciğer enzimleri hangi bilgiyi verir?', 'Açlık kan şekeri glukoz dengesini, aminotransferazlar ise karaciğer hücrelerindeki etkilenmeyi değerlendirmeye yardım eder.', 'Statin kullanımı sırasında bu değerler farklı nedenlerle değişebilir. Değişikliğin büyüklüğü ve eşlik eden bulgular yorumun parçasıdır.', 'Bir laboratuvar değerindeki küçük değişiklikten tek başına ağır organ hasarı sonucu çıkarılamaz.',/seker|glukoz|insulin|karaciger|aminotransferaz/]],
'Statin seçimini etkileyen ilaçlar': [
['Başka bir ilaç statinin etkisini nasıl değiştirir?', 'Karaciğerdeki enzimler bazı statinleri parçalar. Örneğin simvastatinin yıkımında CYP3A4 görev alır.', 'Bu enzim baskılanırsa aynı doz daha yavaş temizlenir. Kandaki statin miktarı yükselebilir ve kas toksisitesi riski artabilir. Enzimin daha etkin çalışması ise düzeyi düşürebilir.', 'Etkileşimin yönünü bulmak için statinin hangi enzimi kullandığını ve eşlik eden ilacın o enzimi nasıl etkilediğini birlikte izle.']],
'Fibratların trigliseritler üzerindeki etkisi': [
['Çekirdekteki bir reseptör kan yağlarını nasıl değiştirir?', 'Fibrat, hücre çekirdeğindeki PPAR-α reseptörüne bağlanır. Bu reseptör yağ metabolizmasında görevli bazı proteinlerin üretimini düzenler.', 'Lipoprotein lipazın etkisi arttığında dolaşımdaki parçacıkların trigliseritleri daha hızlı parçalanır. Dokularda yağ asitlerinin yakımı da artar.', 'Böylece hem dolaşımdaki yükün temizlenmesi hızlanır hem de karaciğerde yeniden trigliserit yapımında kullanılabilecek yağ asidi azalır.']],
'Fibratlarla pankreatiti önleme ve ilaç seçimi': [
['Fibrat tedavisinde neden trigliserit ön plandadır?', 'Ağır trigliserit yüksekliğinde akut pankreatit gelişebilir. Bu risk kandaki trigliserit yükünü azaltmayı öncelikli hale getirir.', 'Fibratlar trigliseritten zengin parçacıkların temizlenmesini hızlandırır. Beklenen koruyucu etki, pankreatit riskini artıran bu yükün azalmasına dayanır.', 'Aynı gruptaki ilaçların etkileşimleri farklı olabilir. Eşlik eden ilaçlar ve organ işlevleri seçimde bu nedenle önemlidir.'],
['Statinle birlikte fibrat kullanıldığında hangi risk izlenir?', 'Statin ve fibrat birlikte kullanıldığında kas hastalığı, yani miyopati riski artar.', 'Kas dokusunun ağır biçimde parçalandığı tabloya rabdomiyoliz denir. Bu, birlikte kullanım sırasında nadiren gelişebilen ciddi bir sorundur.', 'Derste bu kombinasyon gerektiğinde fenofibratın tercih edilmesinin nedeni kas güvenliğidir. Fenofibratla da miyopati riski sürer.',/statin|miyopati|rabdomiyoliz|kas |gemfibrozil/]],
'Niasinin kan yağlarına etkisi': [
['Yağ dokusunda başlayan etki nasıl LDL’ye kadar ulaşır?', 'Yağ dokusundaki lipaz, depolanmış trigliseritleri parçalayarak yağ asitlerini serbest bırakır. Niasin bu parçalanmayı baskılar.', 'Karaciğere daha az yağ asidi gelir. Trigliserit yapımı için kullanılabilecek madde azalınca karaciğerin kana verdiği VLDL miktarı da azalır.', 'VLDL, LDL’nin öncüllerinden biridir. Dolayısıyla VLDL üretimindeki azalma LDL oluşumunu da azaltabilir. Niasinin lipid profilinde ayrıca HDL yükselmesi görülür.']],
'Niasin kullanırken hangi bulgular kararı değiştirir?': [
['Niasinle görülen kızarma neden zamanla azalabilir?', 'Niasin kullanımı sırasında derideki damarların genişlemesi yüzde sıcaklık ve kızarma hissi oluşturabilir. Bu belirti özellikle başlangıçta dikkat çeker.', 'Aynı uyarana verilen yanıt kısa sürede zayıflayabilir. Bu hızlı azalmaya taşifilaksi denir.', 'Azalan yanıt burada kızarmadır. Kan yağları üzerindeki etkinin de aynı biçimde kaybolduğu sonucuna varılmaz.'],
['Niasinin diğer etkileri nasıl değerlendirilir?', 'Niasinin sindirim sistemi, kan basıncı ve metabolizma üzerindeki etkileri ayrı değerlendirilir. Yakınmanın yeri ve eşlik eden hastalık önemlidir.', 'Örneğin mide yakınmalarında ülser öyküsü, tansiyon düşmesinde ise birlikte alınan antihipertansif ilaçlar anlam kazanır.', 'Bu yüzden geçici kızarmanın zamanla azalması, diğer istenmeyen etkilerin de kendiliğinden kaybolacağını göstermez.',/mide|ulser|asit|glukoz|tansiyon|karaciger|seker|urik|gut|bulanti/]],
'Safra asidi bağlayan reçineler': [
['Bağırsakta kalan bir reçine kolesterolü nasıl etkiler?', 'Karaciğer kolesterolden safra asitleri üretip bunları bağırsaklara gönderir. Normalde büyük bölümü yeniden emilerek karaciğere döner.', 'Kolestiramin gibi reçineler bağırsak boşluğunda safra asitlerini bağlar. Bağlı safra asitleri geri emilemez ve dışkıyla kaybedilir.', 'Karaciğer kaybı karşılamak için yeni safra asidi üretir. Böylece kolesterol tüketimi artar.']],
'Reçineler LDL düzeyini nasıl düşürür?': [
['Safra asidi kaybı neden kandan LDL alımını artırır?', 'Bağırsaktan daha az safra asidi döndüğünde karaciğerin yenisini üretmesi gerekir. Bunun için hücre içi kolesterol kullanılır.', 'Hücre azalan kolesterolü karşılamak üzere yüzeyindeki LDL reseptörlerini artırır. Daha çok LDL parçacığı içeri alınır.', 'Reçine bağırsakta kalır. Kan LDL’sini düşüren son basamak karaciğerdeki bu reseptör yanıtıdır.']],
'Reçine tedavisinde hasta seçimi ve öğünler': [
['Reçinelerde LDL ve trigliserit neden birlikte değerlendirilir?', 'Safra asitleri normalde FXR adlı reseptörü uyarır. Reçineler safra asitlerini bağladığında bu uyarı azalır.', 'FXR uyarısının azalmasıyla plazma trigliseritleri yükselebilir. Aynı sırada karaciğerin LDL alımı arttığı için LDL düşebilir.', 'Başlangıçta trigliserit yüksekliğinin olup olmadığı bu nedenle önemlidir. Öğünle ilişki ise reçinenin bağırsakta safra asitleriyle karşılaşmasıyla ilgilidir.']],
'Reçinelerin yan etkileri ve ilaç etkileşimleri': [
['Bir reçine başka bir ilacın etkisini neden azaltabilir?', 'Reçine bağırsak boşluğunda kalır. Safra asitlerinin yanı sıra bazı ilaçları da bağlayabilir.', 'Bağlanan ilacın bağırsak duvarından geçebilen serbest miktarı azalır. Aynı doz alınsa bile dolaşıma daha az ilaç ulaşabilir.', 'Alım zamanlarını ayırmanın amacı iki maddenin bağırsakta karşılaşmasını azaltmaktır. Kabızlık gibi yerel etkiler de reçinenin bağırsakta kalmasıyla ilişkilidir.']],
'Ezetimib ve bağırsaktan sterol emilimi': [
['Ezetimib bağırsaktan kolesterol emilimini nasıl azaltır?', 'Besinlerle gelen ve safrayla bağırsağa atılan kolesterol, bağırsak hücresinin fırçamsı kenarına ulaşır. NPC1L1 bu yüzeyde sterollerin hücreye alınmasına yardım eder.', 'Ezetimib taşıyıcıyı engeller. Bağırsak hücresine daha az kolesterol girer ve karaciğere bağırsaktan daha az kolesterol taşınır.', 'Karaciğer ihtiyacının daha büyük bölümünü kandan LDL alarak karşılar. Böylece kandaki LDL düşer. Bitkisel sterollerin girişinin de azalması fitosterolemideki etkisini açıklar.'],
['Ezetimibin emilmesiyle kolesterol emiliminin azalması çelişir mi?', 'İki ayrı madde izleniyor. İlki ağızdan alınan ezetimibdir. İlaç emilir ve etkin bir glukuronid biçimine dönüşebilir.', 'İkincisi bağırsak içindeki kolesteroldür. Ezetimibin hedefi bu sterolün hücreye girişinde görev alan NPC1L1 proteinidir.', 'İlacın vücuda girebilmesi, kolesterolün girişini azaltmasına engel olmaz. Bir reçinenin ilacı bağlaması ise ilk basamağı, ilacın emilimini etkiler.',/glukuronid|konjugasyon|kendi emilim|hizla emil|plazma|recine|enterohepatik/,/ezetimib hizla emilir/],
['Ezetimib CYP enzimiyle parçalanmıyorsa karaciğer neden izlenir?', 'Bir enzimin substratı, o enzimin kimyasal olarak değiştirdiği maddedir. Ezetimib sitokrom P450 enzimlerinin substratı değildir.', 'Bu ifade ilacın vücutta nasıl işlendiğiyle ilgilidir. Karaciğer işlevlerinin ilaçtan etkilenip etkilenmeyeceği ise ayrı bir güvenlik sorusudur.', 'Derste ezetimib ile karaciğer işlevlerinde geri dönüşlü değişiklik olabileceği anlatılıyor. Statinle birlikte kullanımda bu ayrım önem kazanır.', /substrat|sitokrom|karaciger islev/, /statine ezetimib eklerken/]],
'Reçinenin alınma zamanı': [
['İlaçların alım sırası neden önemli?', 'Reçine bağırsaktan hemen kaybolmaz. Aynı dönemde bağırsakta bulunan başka bir ilacı bağlayabilir.', 'Bağlanan miktar arttıkça o ilacın kana geçebilen miktarı azalabilir. Etkileşim emilim aşamasında gerçekleşir.', 'Bu nedenle reçineden önce ve sonra beklenen süreler farklı olabilir. Dersteki zaman aralığını yorumlarken önce hangi ilacın alındığını belirle.']],
'Lomitapid ve trigliserit aktarımı': [
['Lomitapid VLDL oluşumunu nasıl azaltır?', 'Karaciğerde VLDL oluşabilmesi için trigliseritlerin yeni parçacığa yüklenmesi gerekir. Bu aktarımı mikrozomal trigliserit transfer proteini, kısaca MTP sağlar.', 'Lomitapid MTP’yi baskılar. Yeni VLDL parçacıklarının oluşturulması ve karaciğerden salgılanması azalır.', 'Kana daha az VLDL çıkarken karaciğerde trigliserit birikebilir. Aynı mekanizma hem beklenen lipid etkisini hem karaciğerle ilgili riski açıklar.']],
'Homozigot ailesel hiperkolesterolemide lomitapid ve mipomersen': [
['LDL reseptörleri az çalışırken LDL üretimi nasıl azaltılabilir?', 'LDL’nin bir bölümü VLDL’den oluşur. VLDL’nin kurulabilmesi için hem yapısal protein Apo B-100 hem de trigliserit aktarımı gerekir.', 'Lomitapid yağ aktarımını engeller. Mipomersen ise Apo B-100 üretimini azaltır. İki müdahale de parçacık oluşumunu sınırlar.', 'Böylece LDL’nin kaynağına giden yol daralır. Reseptör işlevinin çok az olduğu bir tabloda üretim basamağının neden tartışıldığı anlaşılır.']],
'PCSK9 üzerinden LDL düzeyini düşürmek': [
['Reseptörü korumak LDL’yi nasıl düşürür?', 'Bir LDL reseptörü parçacığı hücreye aldıktan sonra yüzeye dönebilir. Aynı reseptör böylece birden çok kez kullanılabilir.', 'PCSK9, bağlandığı reseptörü yıkıma yönlendirir. Evolokumab ve alirokumab dolaşımdaki PCSK9’u bağlayınca daha fazla reseptör geri döner.', 'Karaciğerin yüzeyinde kullanılabilir reseptör sayısı arttıkça dolaşımdan daha fazla LDL alınır. Kanda ölçülen LDL bu nedenle azalır.'],
['İnklisiran PCSK9’u hangi aşamada azaltır?', 'Karaciğer hücresi PCSK9 proteinini üretirken genetik bilgiyi kullanır. İnklisiran, küçük interferans RNA’sı olarak adlandırılan bir siRNA’dır.', 'Hücrede PCSK9 üretiminin azalmasını sağlar. Böylece LDL reseptörlerini yıkıma yönlendirecek daha az PCSK9 bulunur.', 'Antikorlar önceden üretilmiş proteini bağlar. İnklisiran ise yeni protein oluşumunu azaltır. İki yolun ortak sonucu reseptörlerin korunmasıdır.',/inklisiran|rna|uretirse|yapimini/,/antikorlar var olan pcsk/]],
'Karaciğerde kolesterol sentezi ve bempedoik asit': [
['Bempedoik asit sentez yolunun neresinde çalışır?', 'Kolesterol üretiminde önce asetil-KoA gibi yapı taşları gerekir. ATP sitrat liyaz bu yapı taşlarının sağlanmasına katkıda bulunur.', 'Bempedoik asit bu enzimi baskılar. Etki, statinlerin hedef aldığı HMG-KoA redüktazdan daha önceki bir basamaktadır.', 'Karaciğerde kolesterol üretimi azalınca hücre LDL reseptörleri aracılığıyla kandan daha fazla kolesterol alabilir.']],
'Evinakumabın hedefi ve ek etkisi': [
['Baskılayıcı bir proteini engellemek neden lipazları etkinleştirir?', 'Lipoprotein lipaz ve endotel lipaz yağların işlenmesinde görev alır. ANGPTL3 proteini bu enzimlerin etkinliğini sınırlar.', 'Evinakumab ANGPTL3’e bağlandığında enzimler üzerindeki baskı azalır. İki engelleyici etkinin peş peşe gelmesi net olarak enzim etkinliğini artırır.', 'Bu yüzden hedefi sorulduğunda antikorun bağlandığı ANGPTL3 ile etkinliği artan lipazları ayırmak gerekir.']],
'Lipoprotein(a) ve trigliserit için farklı antisens tedaviler': [
['Antisens ilaçların etkisini hangi hedef belirler?', 'Antisens tedavide belirli bir proteinin üretilmesini sağlayan genetik mesaj hedeflenir. Mesaj değiştikçe etkilenen protein de değişir.', 'Derste pelakarsen Lp(a) düzeyiyle ilişkilendirilir. Volanesorsen ise Apo C-III üretimini baskılayarak trigliseritleri azaltır.', 'Bu grubu öğrenirken her ilacı önce hedeflediği proteinle, ardından değişen kan yağıyla eşleştir.']],
'Torsetrapibin klinik sonuçları': [
['HDL yükselmesi neden tek başına başarı kanıtı sayılmaz?', 'HDL düzeyi laboratuvarda ölçülen bir göstergedir. Kalp krizi ve ölüm gibi olaylar ise hastanın doğrudan yaşadığı klinik sonuçlardır.', 'Torsetrapib HDL’yi yükseltip LDL’yi düşürdü. Buna rağmen çalışmada tedavi grubunda kalp ve damar olayları ile ölümler arttı.', 'Bir tedavinin etkisi değerlendirilirken hedeflenen laboratuvar değişikliğiyle birlikte hastalığın seyrine ve zararlı etkilere de bakılır.']],
'Gebelikte dislipidemi tedavisi': [
['Gebelikte lipid tedavisinin amacı nasıl belirlenir?', 'Gebelikte bir ilacın değerlendirilmesinde hem annenin karşılaştığı risk hem de fetüsün ilaca maruz kalma olasılığı önemlidir.', 'Uzun vadeli LDL yüksekliği ile ağır trigliserit yüksekliğine bağlı pankreatit riski farklı zaman ölçeklerinde ele alınır. Beslenme ve yaşam biçimi bu değerlendirmede temel yer tutar.', 'Bu nedenle gebelikle ilgili cümlelerin hangi lipid bozukluğuna ve hangi risk düzeyine ait olduğuna dikkat etmek gerekir.']],
'Son tekrar': [
['LDL düşüren ilaçları etki yerlerine göre nasıl ayırırsın?', 'Bağırsakta ezetimib sterol girişini, reçineler safra asitlerinin geri emilimini azaltır. İki yol da karaciğerin kolesterol dengesini değiştirir.', 'Karaciğerde statinler kolesterol yapımını azaltır. PCSK9’u hedefleyen ilaçlar ise LDL reseptörlerini yıkımdan korur.', 'İlaç adından önce hedefi bul. Ardından bu değişikliğin LDL üretimini mi yoksa kandan temizlenmesini mi etkilediğini izle.']],
};

const mantar: Notlar = {
'Mantar enfeksiyonunda tedavinin hedefi': [
['Bir antifungalin işe yaraması için hangi koşullar gerekir?', 'Mantar ve insan hücrelerinin birçok yapısı benzerdir. Mantar zarındaki ergosterol ve hücre duvarındaki glukan gibi farklılıklar ilacın seçici etkisini mümkün kılar.', 'İlaç etkene karşı etkin olsa bile enfeksiyonun bulunduğu dokuya yeterince ulaşmalıdır. Deri yüzeyi ile derin organlarda gereken dağılım farklıdır.', 'Bu yüzden hedef yapı, enfeksiyonun yeri ve hastanın ilacı tolere edebilmesi birlikte değerlendirilir.']],
'Amfoterisin B hangi dokulara ulaşır?': [
['Kanda bulunan ilaç neden her dokuya aynı ölçüde geçmez?', 'Bir ilacın dolaşıma girmesi ilk basamaktır. Etki göstereceği bölgeye ulaşabilmesi için kan ile doku arasındaki engelleri de aşması gerekir.', 'Amfoterisin B ağızdan çok az emilir. Damar yoluyla bu emilim sorunu aşılır, ancak beyin omurilik sıvısına geçişi yine sınırlı kalır.', 'BOS kısaltması beyin omurilik sıvısını ifade eder. Kandaki ilaç miktarı ile BOS’taki miktar bu nedenle ayrı değerlendirilir.']],
'Mantar hücresinde ilaçların hedefleri': [
['Zar ile duvarı ayırmak hangi ilaçları anlamayı kolaylaştırır?', 'Mantar hücresini dıştan saran duvar mekanik destek verir. Hemen altında yer alan hücre zarı maddelerin hücreye girişini ve çıkışını düzenler.', 'Duvarın dayanıklılığında glukan, zarın düzeninde ergosterol görev alır. Ekinokandinler glukan yapımını azaltır. Amfoterisin B mevcut ergosterole bağlanır.', 'Azoller de zarı etkiler, ancak bunu ergosterol üretimini azaltarak yapar. Aynı yapıyı etkileyen ilaçlar farklı basamaklarda çalışabilir.'],
['Hücre içindeki hedefler çoğalmayı nasıl etkiler?', 'Mantarın çoğalabilmesi için genetik materyalini kopyalaması ve bölünme sırasında düzenli biçimde dağıtması gerekir.', 'Flusitozinden hücre içinde oluşan ürünler nükleik asit yapımını bozar. Griseofulvin ise hücre bölünmesinde görev alan mikrotübülleri etkiler.', 'Bu iki süreçten biri aksadığında hücrenin yeni hücreler oluşturması zorlaşır.',/griseofulvin|mikrotubul|flusitozin|dna|rna|mitoz/]],
'Amfoterisin B ile gözenek oluşumu ve direnç': [
['Amfoterisin B mantar hücresinin iç dengesini nasıl bozar?', 'Sağlam hücre zarı iyonların hangi yönde ve ne kadar geçeceğini düzenler. Ergosterol bu zarın yapısına katılan bir steroldür.', 'Amfoterisin B ergosterole bağlandığında zar içinde küçük geçiş yolları, yani porlar oluşabilir. Potasyum gibi hücre içinde tutulması gereken maddeler dışarı kaçar.', 'Hücrenin iç ortamını koruması zorlaşır. Ergosterol miktarı veya ilacın bağlanması azalırsa daha az por oluşur ve mantarın ilaca duyarlılığı düşebilir.']],
'Amfoterisin B ile tedavi': [
['Bir ilacın mantarı hızla öldürmesi nasıl yorumlanır?', 'Fungisidal etki, canlı mantar hücrelerinin sayısının azalmasıdır. Amfoterisin B’nin zarda oluşturduğu hasar böyle bir etki sağlayabilir.', 'Başlangıç tedavisinde mantar yükünün azaltılması önem taşıyabilir. Daha sonraki aşamada etkinliğin sürmesi, dokuya geçiş ve toksisite de hesaba katılır.', 'Bir etkenin amfoterisin B’ye duyarlı olması tek başına bu ilacı ilk tercih yapmaz. Dersteki kullanımı enfeksiyonun türü ve tedavinin evresiyle birlikte değerlendir.']],
'Amfoterisin B ile infüzyon reaksiyonları ve organ hasarı': [
['İnfüzyon reaksiyonu ile birikimli toksisite nasıl ayrılır?', 'İnfüzyon, ilacın belirli bir süre içinde damardan verilmesidir. Veriliş sırasında ortaya çıkan ateş ve titreme erken bir reaksiyonu düşündürür.', 'Tedavi sürdükçe toplam maruziyet artar. Böbrek işlevinde bozulma gibi etkiler bu aşamada önem kazanır. Kümülatif sözcüğü toplam maruziyetin zamanla birikmesini ifade eder.', 'Bir yan etkiyi yorumlarken ilk soru belirtinin ne zaman başladığıdır. Ardından hangi organın işlevinin değiştiğine bakılır.'],
['Böbrek etkilenmesi neden farklı kan bulguları verir?', 'Böbrek kanı süzer, tübüller aracılığıyla maddelerin geri emilimini düzenler ve alyuvar üretimini uyaran eritropoietini salgılar.', 'Kan akımı azalırsa süzülme düşebilir ve azotlu atıklar kanda birikir. Buna azotemi denir. Tübül hasarı ise elektrolit kaybına yol açabilir.', 'Eritropoietin üretiminin azalması alyuvar yapımını da azaltır. Böylece anemi ve azotemi aynı organın farklı işlevlerinin etkilenmesiyle açıklanabilir.',/bobrek|perfuzyon|azotemi|tubul|potasyum|anemi|eritropoietin|alyuvar/]],
'Flusitozinin vücutta dağılımı ve böbrekten atılımı': [
['Flusitozinde böbrek işlevi neden ilaç düzeyini değiştirir?', 'Bir ilacın dokulara geçebilmesi ile vücuttan uzaklaştırılması iki ayrı süreçtir. Flusitozin beyin omurilik sıvısına ulaşabilir ve büyük ölçüde böbrekten atılır.', 'Böbrek işlevi azaldığında önceki dozun daha büyük bir bölümü vücutta kalır. Yeni dozlar eklendikçe birikim olabilir.', 'Aynı miktarda ilaç verilse bile kan düzeyinin yükselmesi böyle açıklanır. Böbrek işleviyle toksisite izlemi arasındaki bağlantı budur.']],
'Flusitozinin etkisi ve birlikte kullanım gerekçesi': [
['Flusitozin mantar hücresinde nasıl etkinleşir?', 'Flusitozin, sitozin permeaz adlı taşıyıcıyla mantar hücresine girer. Hücre içinde 5-florourasile dönüştürülür.', 'Bu maddeden oluşan ürünler RNA’nın işlevini ve DNA yapımını bozar. Mantarın protein üretimi ve çoğalması aksar.', 'Tek başına flusitozine hızla direnç gelişebilir. Birlikte kullanımda amaç direnç gelişimini sınırlamak ve ilaçların birbirinin etkisini güçlendirmesinden, yani sinerjiden yararlanmaktır.'],
['Seçici etki varken kemik iliği neden etkilenebilir?', 'Seçicilik, ilacın mantar hücresinde daha kolay etkinleştiğini anlatır. İnsan dokularında hiçbir zararlı etki oluşmayacağı anlamını taşımaz.', 'Flusitozinle ilişkili toksik ürünler hızla yenilenen hücreleri etkileyebilir. Kemik iliği sürekli kan hücresi ürettiği için bu etkiye duyarlıdır.', 'Kan hücrelerinin sayısında azalma görülebilir. İlacın böbrekten atılımı yavaşladığında düzey takibinin önem kazanmasının bir nedeni de budur.',/kemik iligi|toksik|yan etki|kan sayimi|trombosit|akyuvar/]],
'Flusitozin düzeyinin izlemi': [
['Bir ilacın yan etkisi diğerinin düzeyini nasıl yükseltebilir?', 'Flusitozinin vücuttan uzaklaştırılmasında böbrek önemli rol oynar. Amfoterisin B ise böbrek işlevini azaltabilir.', 'Böbrek daha az flusitozin uzaklaştırdığında aynı dozla daha yüksek kan düzeyi oluşabilir.', 'Bu bağlantı, birlikte kullanım sırasında böbrek işleviyle flusitozin düzeyinin neden beraber değerlendirildiğini açıklar.']],
'Azollerin ortak hedefi ve klinik farkları': [
['Azoller ergosterol yapımını nasıl kesintiye uğratır?', 'Mantar hücresi zarını yenilemek için ergosterol üretir. Üretim sırasında lanosterolün yapısından bir metil grubunun çıkarılması gerekir.', 'Bu basamağı 14α-demetilaz enzimi gerçekleştirir. Azoller enzimi baskıladığında ergosterol azalırken dönüşümü tamamlanmamış steroller birikir.', 'Zarın bileşimi değişir ve normal işlevleri aksar. Azoller yeni ergosterol yapımını azaltır, amfoterisin B ise zarda bulunan ergosterole bağlanır.'],
['Aynı hedefe etki eden azoller neden farklı bölgelerde kullanılır?', 'Ağızdan alınan miktarın önce bir bölümü kana geçer. Dolaşımdaki ilacın bir bölümü de enfeksiyonun bulunduğu sıvı veya dokuya ulaşır.', 'Bir ilacın iyi emilmesi, örneğin beyin omurilik sıvısına da iyi geçeceğini garanti etmez. Bu geçiş her azolde farklıdır.', 'Tedaviye ilişkin cümleyi yorumlarken etkenin duyarlılığı ve ilacın ilgili bölgede ulaşabildiği düzey birlikte değerlendirilir.',/emil|doku|serum|bos\b|beyin|dagil|agizdan|gecis|damar|biyoyararlan/]],
'Ketokonazolün sistemik kullanımını sınırlayan özellik': [
['Enzim seçiciliği ketokonazol için neden önemlidir?', 'Azollerin mantarda hedeflediği enzim sitokrom P450 ailesindendir. İnsanda da aynı aileden, farklı görevleri olan enzimler bulunur.', 'Ketokonazol insan enzimlerini de belirgin biçimde baskılayabilir. Böylece mantardaki hedefe etki ederken ilaç metabolizması ve steroid üretimi de etkilenebilir.', 'Sistemik kullanımda güvenliği sınırlayan unsur, bu etkilerin mantar dışındaki dokulara da ulaşabilmesidir.']],
'İtrakonazolün emilimi ve tedavideki yeri': [
['Formülasyon itrakonazolün etkisini nasıl değiştirir?', 'Bir ilacın bağırsaktan emilebilmesi için önce uygun biçimde çözünmesi gerekir. İtrakonazolün düşük çözünürlüğü bu basamağı sınırlayabilir.', 'Bazı formülasyonlarda siklodekstrin, ilacın sıvı ortamda çözünmesine yardım eden taşıyıcıdır. Formülasyon değiştiğinde emilim de değişebilir.', 'Kana geçiş ile enfeksiyon bölgesine dağılım ayrıca değerlendirilir. Örneğin itrakonazolün beyin omurilik sıvısına geçişi sınırlıdır.']],
'Flukonazolün dokuya geçişi ve kullanım alanları': [
['Flukonazolün BOS’a geçmesi neden önemlidir?', 'BOS, beyin ve omuriliği çevreleyen sıvıdır. Bu bölgede yerleşen bir enfeksiyonda ilacın dolaşımdan sıvıya yeterli miktarda geçmesi gerekir.', 'Flukonazol bu sıvıya iyi ulaşır. Bu özellik kriptokok menenjiti anlatımında neden flukonazolden söz edildiğini açıklar.', 'Dokuya geçiş yalnızca bir koşuldur. Mantar türünün ilaca duyarlılığı ve tedavinin hangi aşamasında bulunulduğu da önemlidir.'],
['Her Candida türü aynı ölçüde duyarlı mıdır?', 'Candida birden fazla türü kapsayan bir cinstir. Türler azollere duyarlılık bakımından farklılık gösterebilir.', 'Bir ilacın hedef bölgeye iyi ulaşması, dirençli bir etkenin o ilaca yanıt vermesini sağlamaz.', 'Bu nedenle dersteki duyarlılık veya direnç bilgisini belirtilen türle birlikte oku. Koruyucu kullanımın amacı da mevcut enfeksiyonu tedavi etmekten farklıdır.',/candida|koruyu|profilaksi|direnc/]],
'Vorikonazol ve invaziv aspergilloz': [
['Vorikonazol anlatımında görme değişiklikleri neden vurgulanır?', 'İnvaziv aspergillozda mantar dokuların içine ilerler. İlaç seçiminde Aspergillus’a etkinlik ve enfeksiyon bölgesine ulaşma önemlidir.', 'Vorikonazol bu bağlamda anlatılan bir azoldür. Uygulamadan sonra geçici görme değişiklikleri ortaya çıkabilir. Bu, ilacın ayırt ettirici yan etkilerinden biridir.', 'İlacın kullanım gerekçesi mantara karşı etkisidir. Görsel belirtiler ise tedavi sırasında izlenen istenmeyen etkiyi anlatır.'],
['Vorikonazol takrolimus düzeyini neden yükseltebilir?', 'CYP3A4, karaciğerde takrolimusun parçalanmasına katkıda bulunan bir enzimdir. Vorikonazol bu enzimi baskılayabilir.', 'Enzim daha yavaş çalıştığında aynı zaman aralığında daha az takrolimus parçalanır. Alınan miktar değişmese bile kanda birikebilir.', 'Etkileşimde enzimi baskılayan vorikonazol, düzeyi yükselen ise takrolimustur.',/takrolimus|cyp|etkilesim|sitokrom|enzimi baski/,/karacigerde bazi ilaclarin parcalanmasinda/]],
'Posakonazol ile kurtarma tedavisi ve korunma': [
['Kurtarma tedavisi ve korunma hangi aşamalarda gündeme gelir?', 'Kurtarma tedavisinde mevcut enfeksiyona karşı başlanan tedaviden yeterli yanıt alınamamış veya tedavi sürdürülememiştir.', 'Korunmada ise henüz gelişmemiş bir enfeksiyonun ortaya çıkma riskini azaltmak amaçlanır. Bu kullanıma profilaksi denir.', 'Posakonazol iki bağlamda da geçebilir. Cümlede tanımlanmış bir enfeksiyon mu yoksa yüksek enfeksiyon riski mi bulunduğuna dikkat et.'],
['Posakonazol anlatılırken neden sıvı form belirtiliyor?', 'Ağızdan kullanılan bir ilacın hazırlanış biçimi, bağırsaktan emilen miktarı değiştirebilir.', 'Derste anlatılan posakonazol süspansiyonunda yağlı öğün emilimi artırabilir. Böylece aynı miktar ilaçtan daha fazla etkin madde dolaşıma geçer.', 'Bu bilgi ilgili sıvı form için geçerlidir. Başka bir formülasyon veya azol için aynı öğün etkisini varsayamayız.',/sivi|yagli|ogun|emil|suspansiyon/]],
'İsavukonazol ve ön ilaç dozu': [
['İsavukonazonyum ile isavukonazol arasındaki ilişki nedir?', 'İsavukonazonyum sülfat vücuda verilen ön ilaçtır. Vücutta dönüşüme uğrayarak mantar üzerinde etkili olan isavukonazolü oluşturur.', 'Ön ilacın toplam kütlesine dönüşüm sırasında ayrılan bölüm de dahildir. Etkin maddenin kütlesi bu nedenle farklı görünebilir.', 'İki miktarı değerlendirirken her birinin hangi molekülü ifade ettiğine bak. Aynı uygulama iki farklı kimyasal biçim üzerinden anlatılabilir.']],
'Tekrarlayan vulvovajinal kandidiyaziste otesekonazol': [
['Otesekonazolün hedefi mantar zarını nasıl etkiler?', 'Mantar, hücre zarında kullanacağı ergosterolü üretirken bir sterolden metil grubu çıkarır. Bu basamak bir mantar enzimiyle yürütülür.', 'Otesekonazol enzimi baskıladığında ergosterol üretimi azalır. İşlemi tamamlanamayan metilli steroller birikmeye başlar.', 'Zarın düzeni bozulur. Bu mekanizma ilacın etkisini açıklar. Derste anlatılan tekrarlamayı önleme endikasyonunun onayı yalnız üreme potansiyeli olmayan kadınları kapsar. O anda gebe olmamak tek başına bu koşulu karşılamaz.']],
'Otesekonazolün yan etkileri ve ilaç etkileşimleri': [
['Bir taşıyıcının baskılanması diğer ilacı nasıl etkiler?', 'BCRP adı verilen taşıyıcı bazı ilaçları hücre dışına taşır. Taşınan maddeye substrat denir. Rosuvastatin bu taşıyıcının substratlarından biridir.', 'Otesekonazol taşıyıcının çalışmasını baskılayabilir. Bu durumda rosuvastatinin vücuttaki düzeyi artabilir.', 'Buradaki etkileşimi çözmek için önce taşınan ilacı belirle. Yan etki riski artabilen ilaç rosuvastatindir.']],
'Ekinokandinlerin uygulama yolu ve dozları': [
['Yükleme ve idame dozları neden farklı olabilir?', 'Yükleme dozu tedavi başlangıcında hedef ilaç düzeyine daha hızlı ulaşmak içindir. İdame dozu daha sonra vücuttan uzaklaştırılan miktarı karşılamaya yardım eder.', 'Ekinokandinler damar yoluyla uygulanır. Grubun üyeleri vücutta kalış süresi ve izledikleri yollar açısından farklılık gösterebilir.', 'Bu yüzden bir uygulama şemasını okurken önce ilaç adını, ardından ilk uygulamanın mı yoksa sonraki uygulamaların mı anlatıldığını belirle.']],
'Ekinokandinlerin hedefi ve klinik kullanımı': [
['β-glukan azalınca mantar hücresi neden zarar görür?', 'Mantar hücresinin duvarı, hücrenin içinden gelen basınca karşı destek sağlar. β-glukan bu duvarın dayanıklılığına katkıda bulunan bir yapı taşıdır.', 'Kaspofungin gibi ekinokandinler glukan sentaz enzimini baskılar. Hücre duvarı yenilenirken yeterli glukan eklenemez.', 'Duvar zayıflar ve hücrenin bütünlüğünü koruması zorlaşır. Böylece enzimin baskılanması hücre duvarındaki yapısal bir eksikliğe dönüşür.']],
'Triterpenoidler ve ibreksafungerp': [
['İbreksafungerp ekinokandinlerle hangi noktada birleşir?', 'İbreksafungerp triterpenoid grubundadır ve ağızdan alınabilir. Bir ilacın kimyasal grubu ve vücuda giriş yolu, hedeflediği enzimi tek başına belirlemez.', 'İbreksafungerp de glukan sentazı baskılar. Mantarın hücre duvarına yeterli glukan eklemesi zorlaşır.', 'Böylece farklı gruplardan iki ilaç aynı duvar bileşeninin yapımını azaltabilir. Ortak nokta glukan sentezidir.']],
'İbreksafungerp kullanımında gebelik ve güvenlik': [
['İlacın mantara etkisi ile gebelikte güvenliği neden ayrı incelenir?', 'Glukan sentezinin baskılanması mantara karşı etkinliği açıklar. Gebelikte ise gelişmekte olan embriyo üzerindeki olası etkiler ayrıca değerlendirilir.', 'İbreksafungerp gebelikte kontrendikedir. Gebe kalabilecek kişilerde tedavi öncesinde gebelik durumunun doğrulanması önerilir.', 'Kontrendikasyon gebelik saptandığında geçerlidir. Doğrulama önerisi ise gebelik durumunun henüz bilinmediği aşamayla ilgilidir.']],
'Araştırma aşamasındaki sistemik antifungaller': [
['Araştırma evresi ilaç hakkında ne söyler?', 'Klinik öncesi araştırmada bir maddenin etkileri insan çalışmalarına geçilmeden incelenir. Klinik aşamalarda ise insanlarda güvenlik ve etkinlik araştırılır.', 'İkinci ve üçüncü aşama ifadeleri, ilacın geliştirilmesinde gelinen noktayı tarif eder. Aşama numarası, diğer ilaçlara göre etki gücünü göstermez.', 'Ders burada notun hazırlandığı tarihteki araştırma durumunu anlatır. Bu bilgiden güncel ruhsat veya tedavi önceliği çıkarılamaz.']],
'Dermatofitozda ağızdan tedavi ve keratinin yenilenmesi': [
['Griseofulvinin etkisi neden doku yenilenmesine bağlıdır?', 'Dermatofitler deri, saç ve tırnak gibi keratin içeren yapılarda yaşar. Griseofulvin yeni oluşan keratine bağlanarak bu dokunun korunmasına yardım eder.', 'Daha önce enfekte olmuş keratin hemen ortadan kalkmaz. Korunan yeni dokunun büyüyerek eski dokunun yerini alması gerekir.', 'Bu yüzden mikrobun çoğalmasının durması ile görünür düzelme arasında zaman geçer. Özellikle yavaş büyüyen tırnakta bu ayrım önemlidir.']],
'Terbinafinin mantarı öldüren etkisi': [
['Terbinafin skualen birikimine nasıl yol açar?', 'Skualen, ergosterol sentezinin erken basamaklarında kullanılan bir maddedir. Skualen epoksidaz onu bir sonraki ürüne dönüştürür.', 'Terbinafin bu enzimi baskıladığında iki değişiklik olur. Kullanılamayan skualen hücre içinde birikir ve ileride üretilecek ergosterol miktarı azalır.', 'Skualen birikimi mantar hücresine zarar verir. Bu mekanizma terbinafinin dermatofitleri öldürücü etkisini anlamayı kolaylaştırır.']],
'Deri ve mukozada yerel tedavi': [
['Ağızdan alınan nistatin nasıl yerel etki gösterir?', 'Bir ilacın ağız yoluyla alınması, önemli miktarda kana geçeceği anlamına gelmez. Nistatin sindirim kanalından çok az emilir.', 'İlaç temas ettiği yüzeyde kalır ve duyarlı Candida hücrelerinin zarını etkileyebilir. Sistemik dolaşıma ulaşan miktar sınırlıdır.', 'Bu yüzden ağız içindeki bir yüzeye temas etmesiyle kan yoluyla derin organlara ulaşması farklı sonuçlar doğurur.']],
'Topikal azollerde etkene ve bölgeye göre seçim': [
['Aynı ilaç grubunda neden farklı uygulama biçimleri vardır?', 'Deri, vajina ve tırnak, ilacın etkene ulaşması açısından farklı yüzeylerdir. Topikal tedavide etkin madde enfeksiyonun bulunduğu yüzeye uygulanır.', 'Bir krem deriye yayılabilir. Tırnak içinse etkin maddenin tırnak yapısına ulaşmasını sağlayacak bir formülasyon gerekir. Derste efinakonazol buna örnektir.', 'İlaç adını çalışırken mantarın türünü, enfeksiyonun yerini ve o bölgeye uygun formu birlikte düşün.']],
'Belirtilerin düzelmesi ve mantarın ortadan kalkması': [
['Kaşıntının azalması neden iyileşmeyi tek başına göstermez?', 'Mantar enfeksiyonuna karşı dokuda gelişen iltihap kaşıntı ve kızarıklığa katkıda bulunur. Belirti ile mantarın canlılığı ayrı ayrı değişebilir.', 'Klotrimazol mantarı etkiler. Betametazon ise iltihabı baskılayarak yakınmaları hafifletebilir.', 'Kızarıklık hızla azalsa bile canlı mantar kalmış olabilir. Belirti düzelmesi ile etkenin ortadan kalkması arasındaki ayrım budur.']],
'Topikal azollerde enfeksiyonun yeri ve ilaç seçimi': [
['İlaç adı aynıyken kullanım yeri neden değişiyor?', 'Yerel tedavide ilacın mantarla doğrudan temas etmesi gerekir. Enfeksiyonun deri kıvrımında ya da mukozada olması uygulamayı değiştirir.', 'Klotrimazol gibi bir etkin madde farklı farmasötik biçimlerde hazırlanabilir. Form seçimi etkin maddenin hedef yüzeyde kalmasına yardım eder.', 'Bu nedenle tablet, krem ve çözelti sözcüklerini okurken ürünün hangi yüzeye uygulanmak üzere hazırlandığını da takip et.']],
'Topikal alilaminler': [
['Alilamin bir ilaç grubu mu, uygulama yolu mu?', 'Alilamin, terbinafinin de bulunduğu ilaç grubunun adıdır. Topikal sözcüğü ise ilacın doğrudan etkilenen yüzeye uygulanmasını anlatır.', 'Terbinafin mantarın skualen epoksidaz enzimini baskılar. Bunun sonucunda ergosterol yapımı azalır ve skualen hücrede birikir.', 'Aynı etkin madde farklı yollardan uygulanabilir. İlacın hücredeki hedefi ile enfeksiyon alanına ulaşma biçimini ayrı düşün.']],
'Gebelikte antifungal seçimi': [
['Gebelikte enfeksiyonun yeri neden önemlidir?', 'Yüzeyde sınırlı bir enfeksiyonda ilaç doğrudan hedef bölgeye uygulanabilir. Doku içine yayılmış enfeksiyonda ise ilacın o dokuya ulaşması gerekir.', 'Uygulama yolu annenin dolaşımına geçen miktarı etkiler. Gebelikte güvenlik değerlendirmesi ayrıca ilaca özgü verilere dayanır.', 'Bir ürünün reçetesiz satılması gebelikte güvenli olduğunu göstermez. Yüzeysel ve invaziv enfeksiyonlar için anlatılan bilgileri kendi koşullarında değerlendir.']],
'Son tekrar': [
['Mantar hücresinde ilacın hedefini nasıl bulursun?', 'Dıştan içe ilerle. Hücre duvarındaki glukanın yapımını ekinokandinler baskılar. Duvarın altındaki zarın temel sterolü ergosteroldür.', 'Amfoterisin B ve nistatin mevcut ergosterole bağlanır. Azoller ve terbinafin ise ergosterol üretimini farklı basamaklarda azaltır.', 'Hücrenin içine geçtiğinde flusitozinin nükleik asitler üzerindeki etkisi öne çıkar. Yapıdan başlayarak ilerlemek ilaç gruplarını ayırmayı kolaylaştırır.']],
};

export const klinikNotlar: Record<string, Notlar> = {
  'k3-17-gis-hastaliklarinin-tedavisinde-kullanilan-ilaclar-1-klinik': {
    'Mide asidinin denetimi': [
      ['Asit arttığında gastrin neden azalır?', 'Gastrin asit üretimini uyaran sinyallerden biridir.', 'Asit artışı D hücrelerinden somatostatin salınmasına yol açar.', 'Somatostatin G hücresinin gastrin salımını azaltır ve uyarı zayıflar.'],
      ['Asetilkolin ve gastrin aynı yere mi bağlanır?', 'İkisi de paryetal hücreye ulaşabilir.', 'Asetilkolin muskarinik reseptörü, gastrin CCK-B reseptörünü uyarır.', 'İki yol da hücre içinde kalsiyum artışıyla ilişkilidir.', /asetilkolin|cck-b/],
    ],
    'Antiasitler': [
      ['Mide boşluğunda asit nasıl azalır?', 'Asit paryetal hücreden mideye salgılanmıştır.', 'Antiasit bu asitle kimyasal tepkimeye girer.', 'Asitlik azalınca mide içindeki pH yükselir.'],
      ['Bir antiasit diğer ilacın emilimini nasıl değiştirir?', 'İlacın çözünmesi ortamın asitliğine bağlı olabilir.', 'Antiasit mide içindeki pH değerini değiştirir.', 'Bu değişiklik bağırsaktan emilebilecek miktarı etkileyebilir.', /cozun|emilim/],
    ],
    'H2 reseptör antagonistleri': [
      ['H2 blokajı yemek sonrası neden sınırlı kalabilir?', 'Histamin paryetal hücreye H2 reseptörüyle sinyal gönderir.', 'H2 antagonisti bu uyarıyı engeller.', 'Yemekten sonra asetilkolin ve gastrin de salgıyı uyarabilir.'],
    ],
    'H2 blokajında güvenlik': [
      ['Simetidin hangi yönleriyle ayrılır?', 'H2 blokajı gruptaki ilaçların ortak etkisidir.', 'Simetidin ayrıca androjen reseptörlerine bağlanabilir.', 'Hormonlarla ilişkili bu özelliği grubun bütününe taşımamak gerekir.'],
      ['Karaciğerdeki etkileşim neden önemlidir?', 'Bazı ilaçlar karaciğer enzimleriyle yıkılır.', 'Simetidin bu yıkım yollarını etkileyebilir.', 'Birlikte alınan ilacın kandaki düzeyi değişebilir.', /karaciger|enzim/],
    ],
    'Proton pompası inhibitörleri': [
      ['Kandaki ilaç azalınca asit salgısı hemen döner mi?', 'Etkinleşen ilaç çalışan proton pompasını hedefler.', 'Bağlandığı pompa geri dönüşsüz baskılanır.', 'Salgının toparlanması yeni pompaların yapılmasını gerektirir.'],
      ['Enterik kaplama neyi korur?', 'Ağızdan alınan ön ilaç önce mideden geçer.', 'Kaplama bu sırada mide asidine dayanır.', 'İlaç bağırsakta serbest kalıp emilebilir.', /enterik|on ilac/],
    ],
    'Asit baskısı ve ilaç etkileşimleri': [
      ['Asit baskılanınca başka bir ilaç neden etkilenir?', 'Bazı ilaçların çözünmesi için asidik ortam gerekir.', 'Asit salgısı azaldığında mide içindeki pH yükselir.', 'Çözünme değişirse emilim de değişebilir.'],
    ],
    'Pompa baskısının klinik kullanımı': [
      ['Ülserin iyileşmesi bakterinin kaybolduğunu gösterir mi?', 'Asit baskılanınca hasarlı yüzey iyileşebilir.', 'Helicobacter pylori varlığında bakterinin ortadan kaldırılması ayrı bir hedeftir.', 'Bu nedenle ülser iyileşmesi ile eradikasyon ayrı değerlendirilir.'],
    ],
    'Uzun kullanım ve etkileşim riski': [
      ['Uzun süren asit baskısında neden emilim konuşuluyor?', 'Mide içindeki asitlik besinlerle alınan maddelerin emilimini etkileyebilir.', 'Pompa baskısı bu ortamı değiştirir.', 'Uzun tedavide demir emilimi azalabilir.'],
    ],
    'Mukoza koruyucular': [
      ['Sukralfatın koruması nerede başlar?', 'Ülser ve erozyon yüzeyde hasarlı alanlardır.', 'Sukralfat bu alanları geçici olarak örter.', 'Böylece hasarlı yüzey üzerinde fiziksel bir koruma oluşur.'],
    ],
    'Prokinetikler': [
      ['Prokinetik ilaçtan beklenen sonuç nedir?', 'Mide boşalması gecikirse içerik midede daha uzun kalır.', 'Prokinetikler sindirim kanalındaki ilerlemeyi kolaylaştırır.', 'Bu etki mide boşalmasının geciktiği durumlarda yarar sağlayabilir.'],
      ['Eritromisin bu başlıkta neden yer alır?', 'Motilin sindirim kanalı hareketleriyle ilişkilidir.', 'Eritromisin motilin reseptörlerini doğrudan uyarır.', 'Burada ilacın bağırsak hareketlerine etkisi ele alınır.', /motilin|eritromisin/],
    ],
    'Laksatifler': [
      ['Lifler dışkı hacmini nasıl artırır?', 'Psyllium ve metilselüloz su tutar.', 'Şişen kitle kolon duvarında gerilme oluşturur.', 'Bu gerilme bağırsak hareketlerini uyarır.'],
      ['Ozmotik etki ne demektir?', 'Ozmotik laksatifler bağırsak içinde su tutar.', 'Bu su dışkının kıvamını değiştirir.', 'Yeterli sıvı alımının önemi buradan gelir.', /ozmotik|hidrasyon/],
    ],
    'Kabızlıkta özel hedefler': [
      ['Opioid kullanan hastada neden reseptör blokajı gündeme gelir?', 'Opioidler bağırsak hareketlerini yavaşlatabilir.', 'Bu durum ameliyat sonrası ileusu uzatabilir.', 'Metilnaltrekson ve alvimopan mü opioid reseptörünü bloke eder.'],
    ],
    'İshalde ilaç seçimi': [
      ['Loperamid ile su emilimi arasındaki bağ nedir?', 'Bağırsaktaki opioid reseptörleri uyarılır.', 'İçeriği ileri taşıyan hareketler yavaşlar.', 'Suyun emilmesi için daha çok zaman kalır.'],
      ['Oktreotid hangi tür ishalle ilişkilidir?', 'Karsinoid tümör ve VIPoma aşırı salgıya yol açabilir.', 'Bu salgı sulu ishale neden olabilir.', 'Somatostatin analoğu oktreotid bu belirtileri hedefler.', /oktreotid|vipoma|karsinoid/],
    ],
    'İrritabl bağırsak sendromu': [
      ['İlaçlar neden baskın yakınmaya göre ayrılır?', 'İshal, kabızlık ve kramp aynı kişide farklı zamanlarda görülebilir.', 'Geçişi yavaşlatmak ile kolaylaştırmak ters yönlü etkilerdir.', 'İlaç hedefini o sıradaki yakınmayla eşleştirmek gerekir.'],
    ],
    'Son tekrar': [
      ['Asitle ilgili ilaçları nasıl sıralayabiliriz?', 'Histamin salgıyı başlatan uyarılardan biridir.', 'Proton pompası salgının son basamağında çalışır.', 'Antiasit ise mideye ulaşmış asitle tepkimeye girer.'],
    ],
    'Çıkmış soru çözümleri': [
      ['İlaç adlarının benzerliği neden yanıltır?', 'Aynı harflerle biten adlar farklı gruplara ait olabilir.', 'Soruda verilen etkiyi ve etki yerini belirle.', 'İlaç adını bu iki bilgiyle birlikte değerlendir.'],
    ],
  },
  'k3-20-antiemetik-ilaclar-klinik': {
    'Kusma refleksi': [
      ['Aynı refleks nasıl farklı yerlerden başlayabilir?', 'Denge organı ve sindirim kanalı ayrı kaynaklardan sinyal gönderir.', 'Beyin sapındaki kusma merkezi bu sinyalleri bir araya getirir.', 'İlaçların aynı sonucu farklı yolları keserek önleyebilmesi buradan gelir.'],
      ['CTZ ile kusma merkezi nasıl ayrılır?', 'CTZ, kandaki kimyasal uyarıları algılayan bölgedir.', 'Burada algılanan uyarı kusma merkezine iletilebilir.', 'Yanıtın oluşmasında farklı kaynaklardan sinyal alan merkez görev yapar.', /ctz|kemoreseptör/i],
    ],
    'Emetik ilaçlar': [
      ['Dopamin blokajı neden iki emetik için aynı sonucu vermez?', 'Apomorfin D2 reseptörlerini uyarır.', 'Bu reseptörler engellendiğinde apomorfinin uyarısı kesilebilir.', 'İpekada başlangıç noktası mide yüzeyinin tahrişidir.'],
    ],
    'Antiemetikler ve serotonin yolu': [
      ['Setronlar hangi mesajı engeller?', 'Bağırsaktan gelen duyu liflerinde serotonine yanıt veren 5-HT3 reseptörleri bulunur.', 'Setronlar bu reseptörleri engeller.', 'Böylece kusmayı başlatan sinyali azaltabilirler.'],
      ['Mide hareketleri değişmeden nasıl kabızlık olabilir?', 'Sindirim kanalının her bölümü aynı yanıtı vermez.', 'Setronlar mide hareketlerini değiştirmeden kalın bağırsağın başlangıcında geçişi yavaşlatabilir.', 'Bu yavaşlama kabızlığı açıklar.', /kabız|geçiş/i],
    ],
    'Kemoterapide diğer hedefler': [
      ['Aprepitantı setronlardan nasıl ayırırız?', 'Aynı yakınmayı önlemek için farklı reseptörler hedeflenebilir.', 'Aprepitant NK1 reseptörünü engeller.', 'Setronların ayırt edici hedefi ise 5-HT3 reseptörüdür.'],
      ['Bir enzimin baskılanması neden ilaç düzeyini yükseltir?', 'CYP3A4 aprepitantın yıkımına katılır.', 'Enzimin etkinliği azalınca ilaç daha yavaş parçalanır.', 'Bunun sonucunda kandaki aprepitant düzeyi artabilir.', /CYP3A4|yıkım/i],
      ['Dronabinol hangi reseptörü etkiler?', 'Dronabinol bir kannabinoiddir.', 'Kusma merkezi çevresinde CB1 reseptörlerini etkinleştirir.', 'Kemoterapiye bağlı kusmada bu yol da hedeflenebilir.', /kannabinoid|dronabinol|CB1/i],
    ],
    'Kaygı ve denge yolları': [
      ['Kaygının azaltılması kusmayı nasıl etkiler?', 'Kaygı kusmayı tetikleyebilir.', 'Benzodiazepinler kaygıyı azaltıp yatıştırır.', 'Bu yarar doğrudan bir antiemetik etkinin kanıtı sayılmaz.'],
      ['Denge uyarısında skopolamin ne yapar?', 'Denge organından gelen sinyaller beyin sapına ulaşır.', 'Bu yolda asetilkolin aracılığıyla iletim olur.', 'Skopolamin bu iletimi baskılar.', /skopolamin|hiyosin/i],
    ],
    'Dopamin blokajı ve sindirim hareketleri': [
      ['Prokinetik etki neyi değiştirir?', 'Antiemetik etki kusmayı azaltmayı anlatır.', 'Prokinetik etki sindirim kanalındaki ilerlemeyle ilgilidir.', 'Metoklopramid mide içeriğinin bağırsağa geçişini de hızlandırır.'],
    ],
    'Taşıt tutmasında antihistaminikler': [
      ['Taşıt tutmasında hangi sinyal azaltılır?', 'Hareket sırasında iç kulaktaki denge organından uyarı gelir.', 'Dimenhidrinat bu uyarıyı azaltır.', 'Bu etki taşıt tutmasında yarar sağlayabilir.'],
    ],
    'Ondansetron ve kusma refleksi': [
      ['İnce bağırsaktaki serotonin kusmayı nasıl başlatır?', 'Kemoterapi ince bağırsakta serotonin salınmasına yol açabilir.', 'Serotonin vagusun duyu liflerindeki 5-HT3 reseptörlerini uyarır.', 'Ondansetron bu basamağı engeller.'],
    ],
    'Son tekrar': [
      ['Bir antiemetiğin hedefini nasıl hatırlarım?', 'Önce uyarının kaynağını belirle.', 'Taşıt tutmasında denge yolunu, kemoterapide serotonin ve nörokinin yollarını düşün.', 'Sonra ilacın etkilediği reseptörü bu yolla eşleştir.'],
    ],
    'Çıkmış soruların çözümleri': [
      ['Birden çok ilaç kusmayı azaltabiliyorsa seçimi ne belirler?', 'Soru kökündeki reseptör veya ek kullanım alanını bul.', 'Her seçeneği bu ikinci özellikle birlikte değerlendir.', 'Yanıtın hem ilaç grubu hem de verilen koşulla uyuşması gerekir.'],
    ],
  },
  'k3-24-kolera-klinik': {
    "Kolera": [
      [
        "Kolerada asıl tehlike nedir?",
        "Toksin bağırsakta sıvı birikmesine yol açar.",
        "Kusma ve ishal bu sıvıyı vücuttan uzaklaştırır.",
        "Dolaşımdaki hacim hızla azalınca şok gelişebilir."
      ]
    ],
    "Bulaş ve salgınlar": [
      [
        "Salgında su neden önemlidir?",
        "Hasta dışkısıyla bakteri çevreye yayılabilir.",
        "Aynı su kaynağını kullanan çok sayıda kişi etkilenebilir.",
        "Ortak kaynağı saptamak korunma önlemlerini yönlendirir."
      ]
    ],
    "Kolera etkeni": [
      [
        "Etkeni nasıl tarif ederiz?",
        "Vibrio cholerae kıvrık bir basildir.",
        "Hafif kıvrım virgülü andırır.",
        "Hızlı hareketini ise kamçı sağlar."
      ]
    ],
    "Salgınlarla ilişkili serogruplar ve biyotipler": [
      [
        "El Tor ile O139 aynı düzeyde mi sınıflanır?",
        "O antijeni serogrubu belirler.",
        "O1 ve O139 salgınlarla ilişkilidir.",
        "El Tor ve klasik, O1 içindeki iki biyotiptir."
      ]
    ],
    "Koleranın patogenezi": [
      [
        "Su neden bağırsak boşluğunda birikir?",
        "Toksinin B bölümü hücreye bağlanır. A bölümü hücrede adenilat siklazı etkinleştirir.",
        "cAMP artınca kriptlerden lümene klor salgısı artar. Su da lümene geçer.",
        "Villüslerden geri emilim de azalınca bol sulu ishal ortaya çıkar."
      ]
    ],
    "Koleranın klinik seyri": [
      [
        "Hafif başlayan bir tabloda hangi değişim tehlikelidir?",
        "İshalin şiddeti hastadan hastaya değişir.",
        "Kayıp arttığında dolaşımdaki kan hacmi azalır.",
        "Tansiyon düşebilir ve kayıp sürerse şok gelişebilir."
      ]
    ],
    "Kolera gravis": [
      [
        "Kolera gravisi muayenede nasıl tanırız?",
        "Ağır sıvı kaybı yüz ve deride iz bırakır.",
        "Gözler ve yanaklar çöker, dudaklar kurur.",
        "Deri gerginliğini kaybeder ve eller buruşur."
      ]
    ],
    "Kolera gravisin seyri": [
      [
        "Dışkı azalınca neden idrara da bakılır?",
        "Ağır kayıpta dışkı azalabilir.",
        "İdrarın da azalması sıvı açığının derinleştiğini düşündürür.",
        "İdrar kesilebilir ve böbrek yetmezliği gelişebilir."
      ]
    ],
    "Koleranın diğer klinik formları": [
      [
        "İshal olmadan ağır kolera görülebilir mi?",
        "Kolera sikkada bağırsak hareketleri durabilir.",
        "İleus nedeniyle hasta dışkılayamaz.",
        "Dışarıdan ishal görülmese de şok gelişebilir."
      ]
    ],
    "Kolerada tanı ve bildirim": [
      [
        "Şüphe ile doğrulama nasıl ayrılır?",
        "Ani ve bol sulu ishal kolerayı düşündürür.",
        "Dışkı incelemesi tanıyı doğrulamaya yardımcı olur.",
        "Kolera saptanınca ilgili birimlere hızla bildirim yapılır."
      ]
    ],
    "Kolerada sıvı tedavisi": [
      [
        "Sıvı desteği neden gecikmemeli?",
        "Kusma ve ishal devam ederken kayıp büyür.",
        "Kan hacmi azalınca tansiyon düşebilir.",
        "Dersin vurgusu, kesin tanıyı beklerken sıvı desteğini geciktirmemektir."
      ]
    ],
    "Dehidratasyon derecesine göre sıvı tedavisi": [
      [
        "Su içme biçimi bize ne anlatır?",
        "Orta derecede kayıpta su içme isteği artabilir.",
        "Ağır kayıpta hasta su içmekte zorlanabilir.",
        "Bilinç, gözler ve deri gerginliğiyle birlikte değerlendirilir."
      ]
    ],
    "Antibiyotik tedavisi": [
      [
        "Net sıvı kaybı ne demektir?",
        "Verilen sıvıyla kaybedilen miktar karşılaştırılır.",
        "Kayıp daha fazlaysa açık büyümeye devam eder.",
        "Ders bu durumu antibiyotik gereksiniminin değerlendirilmesinde ölçütlerden biri olarak ele alır."
      ]
    ],
    "Koleradan korunma": [
      [
        "Sürveyans korunmaya nasıl katkı sağlar?",
        "Olguların görüldüğü yer ve zaman izlenir.",
        "Kümelenme ortak bir kaynağı düşündürebilir.",
        "Önlemler bu kaynağa yöneltilir."
      ]
    ],
    "Kolera aşısı": [
      [
        "Endemik bölge ile aşının ilişkisi nedir?",
        "Endemik bölgede hastalık sürekli görülür.",
        "Bu bölgelere yolculuk öncesinde seyahat sağlığı birimine danışılabilir.",
        "Su ve gıda güvenliği aşıyla birlikte önemini korur."
      ]
    ],
    "Son tekrar": [
      [
        "Çıkmış soruda hangi özellik ayırt ettiriyor?",
        "Dışkı ilk başta yumuşak olabilir.",
        "Sonraki dışkılamalarda giderek sulanır ve pirinç suyunu andırır.",
        "Klasik tarifte ishal ağrısız ve kokusuzdur."
      ]
    ]
  },
  'k3-21-gis-hastaliklarinin-tedavisinde-kullanilan-ilaclar-2-klinik': {
    'GİS hastalıklarında kullanılan ilaçlar 2': [
      ['Dersin iki bölümünü hangi soru birleştiriyor?', 'Bağırsakta iltihap ve hastanın yakınmaları farklı tedavi hedefleri olabilir.', 'Midede de asit salgısı ile yüzeyin korunması ayrı basamaklardır.', 'İlaçları etki ettikleri basamağa göre ayıracağız.'],
    ],
    'İnflamatuvar bağırsak hastalıkları': [
      ['Bir bağırsak kesitinde neye bakıyoruz?', 'Mukoza bağırsağın iç yüzünü örter.', 'İltihabın bu yüzeyden ne kadar derine uzandığını değerlendirebiliriz.', 'Derinliği ve yayılımı birlikte incelemek ülseratif kolit ile Crohn hastalığını ayırmaya yardım eder.'],
      ['Kesintisiz tutulum ne demektir?', 'Ülseratif kolitte iltihap rektumdan başlar.', 'Kolonda komşu alanlara doğru uzanır.', 'Tutulan alanlar arasında sağlam bölümler bırakmaması bu dağılımı anlatır.', /kesintisiz|rektum/],
    ],
    'İlaçla ilişkili kolitler': [
      ['Kolit araştırılırken neden antibiyotik öyküsü sorulur?', 'Antibiyotikler bağırsaktaki bakteri dengesini değiştirebilir.', 'Bu ortamda Clostridium difficile çoğalabilir.', 'İltihap ile daha önce kullanılan ilaç arasında bağlantı kurulabilir.'],
    ],
    'Kronik karın ağrısının değerlendirilmesi': [
      ['Ağrının yeri neden tek başına yetmez?', 'Kramp farklı bölgelerde hissedilebilir ve zaman içinde değişebilir.', 'Ağrının dışkılamayla ilişkisi ayrıca değerlendirilir.', 'Dışkılama sıklığı ve dışkının biçimi ağrının seyrini anlamaya yardım eder.'],
    ],
    'Bağırsak dışı bulgular': [
      ['Bağırsak hastalığında deri neden inceleniyor?', 'İnflamatuvar bağırsak hastalığına başka organlarda bulgular eşlik edebilir.', 'Deri örneğinde ülserin kenarı ve çevresindeki kızarıklık seçilir.', 'Piyoderma gangrenozum ülserli deri tutulumuna bir örnektir.'],
      ['Bir bulgunun nedeni her zaman hastalığın kendisi mi?', 'Bağırsak dışındaki bulguların birden fazla açıklaması olabilir.', 'Hastalık kadar kullanılan ilaçların etkisi de değerlendirilir.', 'Bu nedenle bulgu ile tedavinin zaman ilişkisi önemlidir.', /tedavinin|ilac/],
    ],
    'Bağırsakta tutulumun yaygınlığı': [
      ['Proktit ve pankolit adları neyi anlatır?', 'Proktit rektumla sınırlı iltihaptır.', 'Tutulum sigmoid kolona uzanırsa proktosigmoidit adını alır.', 'Bütün kolona yayıldığında pankolit denir.'],
      ['İleoçekal bölgeyi nasıl bulurum?', 'İleum ince bağırsağın son bölümüdür.', 'Çekum kalın bağırsağın başlangıcındadır.', 'Bu iki bölümün birleşimi Crohn hastalığında tutulum görülebilen ileoçekal bölgedir.', /ileo|cekum/],
    ],
    'İnflamatuvar bağırsak hastalıklarında tedavi': [
      ['Belirtiyi azaltmak ile iltihabı baskılamak nasıl ayrılır?', 'İshal ya da spazm hastanın hissettiği yakınmalar arasındadır.', 'Bu yakınmaları hafifletmek bir tedavi hedefidir.', 'Sülfasalazin ve kortikosteroidler ise iltihabı baskılayan gruplardandır.'],
    ],
    'İrritabl bağırsak sendromunda belirtiye yönelik tedavi': [
      ['İshal azalınca ağrı da geçer mi?', 'Loperamidin burada değerlendirilen etkisi ishal üzerindedir.', 'İshali azaltmada plasebodan daha etkili bulunmuştur.', 'Bu sonuç karın ağrısının da giderildiğini göstermez.'],
    ],
    'Peptik ülserde tedavi hedefleri': [
      ['Asitle ilgili ilaçların hedefleri nasıl ayrılır?', 'Histamin ve asetilkolin asit salgısını uyaran sinyallerdir.', 'Proton pompası salgının son basamağında görev yapar.', 'Mideye salgılanmış asidin nötralizasyonu ise daha sonra gerçekleşir.'],
    ],
    'Proton pompası ve asit salgısı': [
      ['Paryetal hücre neden önemli?', 'Mide asidini salgılayan hücre paryetal hücredir.', 'Gastrin bu hücreyi doğrudan veya histamin aracılığıyla uyarabilir.', 'İlaç hedeflerinden biri uyarıların birleştiği proton pompasıdır.'],
    ],
    'H2 reseptör antagonistleri': [
      ['Biyoyararlanım ile güç aynı şeyi mi ölçer?', 'Biyoyararlanım verilen ilacın dolaşıma ulaşan payıyla ilgilidir.', 'Güç ise aynı etkiyi elde etmek için gereken miktarla karşılaştırılır.', 'Bu yüzden famotidinin gücünü yalnız biyoyararlanımından çıkaramayız.'],
    ],
    'Antimuskarinik ilaçlar': [
      ['Asit salgısında muskarinik reseptörün rolü ne?', 'Muskarinik reseptörler salgıyı uyaran sinyallerin iletimine katılır.', 'Antimuskarinik ilaçlar M1 veya M3 üzerinden bu sinyali engeller.', 'Asit ve pepsin salgısı azalır.'],
    ],
    'Antasitler': [
      ['Nötralizasyon nerede gerçekleşir?', 'Mide asidi hücreden mide boşluğuna geçmiştir.', 'Antasit bu asitle kimyasal tepkimeye girer.', 'Sonuçta mide içeriğinin asitliği azalır.'],
    ],
    'Mukoza koruyucular': [
      ['Sukralfat asitli ortamda nasıl koruma sağlar?', 'Etkinliği düşük pH değerine bağlıdır.', 'Ülser üzerinde bir tabaka oluşturur.', 'Bu tabaka hasarlı yüzeyi örter.'],
      ['Karbenoksolon hangi koruyucu özelliği artırır?', 'Mukus iç yüzeyi örten salgıdır.', 'Karbenoksolon salgı miktarını ve kıvamını artırır.', 'Yüzeyi koruyan salgı yoğunlaşır.', /karbenoksolon|mukus/],
    ],
    'Helicobacter pylori ve eradikasyon': [
      ['Eradikasyon neyi hedefler?', 'Helicobacter pylori mide mukozasıyla ilişkili bir bakteridir.', 'Asit azaltılması ile bakterinin ortadan kaldırılması ayrı hedeflerdir.', 'Eradikasyon sözcüğü bakterinin ortadan kaldırılmasını ifade eder.'],
    ],
    'Son tekrar': [
      ['İki ilacın etkisini nasıl karşılaştırabiliriz?', 'Önce etkilenen dokuyu belirle.', 'Ardından salgının, iltihabın veya yüzey korumasının nasıl değiştiğini izle.', 'İlacın hangi hedefe yönelik olduğunu bu değişiklik açıklar.'],
    ],
    'Çıkmış soru çözümü': [
      ['Soruda aranan ayrım nedir?', 'Bazı ilaçlar hasarlı yüzeyin korunmasına yardım eder.', 'Antasitler ise mide asidiyle tepkimeye girer.', 'Sodyum bikarbonatı ayıran özellik asidi nötralize etmesidir.'],
    ],
  },
  'k3-18-dislipidemide-kullanilan-ilaclar-klinik': lipid,
  'k3-19-antifungal-ilaclar-klinik': mantar,
};

export function klinikAciklama(key: string, s: Satir, rows: Satir[] = []) {
  const notlar = klinikNotlar[key]?.[s.baslik.trim()];
  if (!Array.isArray(notlar)) return;
  const bas = rows.find(x => x.i === s.i && x.baslik === s.baslik);
  const secilen = notlar.find(n => n[4]?.test(s.ara))
    ?? notlar.find(n => bas && n[5]?.test(bas.ara))
    ?? notlar[0];
  const [soru, temel, surec, sonuc] = secilen;
  return { soru, adimlar: [temel, surec, sonuc], diger: notlar.filter(n => n !== secilen) };
}
