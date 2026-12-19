import k324 from './astraK324.json';
import k317 from './astraK317.json';
import k320 from './astraK320.json';
import k321 from './astraK321.json';
import k301 from './astraK301.json';
import k302 from './astraK302.json';
import k303 from './astraK303.json';
import k319 from './astraK319.json';
import k318 from './astraK318.json';
import k315 from './astraK315.json';
import k311 from './astraK311.json';
import k310 from './astraK310.json';
import k309 from './astraK309.json';
import k306 from './astraK306.json';
import k305 from './astraK305.json';
import k304 from './astraK304.json';
import { sade, type Satir } from "./astraModel";

const cumleDersleri: Record<string,Record<number,string[][]>> = {
  'k3-24-kolera-klinik': k324,
  'k3-17-gis-hastaliklarinin-tedavisinde-kullanilan-ilaclar-1-klinik': k317,
  'k3-20-antiemetik-ilaclar-klinik': k320,
  'k3-21-gis-hastaliklarinin-tedavisinde-kullanilan-ilaclar-2-klinik': k321,
  'k3-01-bakteriyel-ishaller-klinik': k301,
  'k3-02-gastroenteritler-klinik': k302,
  'k3-03-gis-motilite-bozukluklari-klinik': k303,
  'k3-19-antifungal-ilaclar-klinik': k319,
  'k3-18-dislipidemide-kullanilan-ilaclar-klinik': k318,
  'k3-15-siroz-ve-komplikasyonlari-klinik': k315,
  'k3-11-gis-kanamalari-klinik': k311,
  'k3-10-sarilikli-hastaya-yaklasim-klinik': k310,
  'k3-09-peptik-ulser-klinik': k309,
  'k3-06-antihelmintik-ilaclar-klinik': k306,
  'k3-05-sulfonamidler-trimetoprim-ve-kinolonlar-klinik': k305,
  'k3-04-ailesel-akdeniz-atesi-klinik': k304,
};

// Sürüm, paragraf ve tam ifade birlikte doğrulanır. Metin değişince eski yorum taşınmaz.
const lipid = 'k3-18-dislipidemide-kullanilan-ilaclar-klinik';
const mantar = 'k3-19-antifungal-ilaclar-klinik';
type Kayit = [metin:string, soru:string, anlam:string, neden:string];
const notlar: Record<string,Record<number,Kayit[]>> = {
[lipid]: {
139: [
['Ezetimibin kendi emilimi reçinelerden etkilenebiliyor.', 'Burada emilen madde hangisi?', 'Ağızdan alınan ezetimibin kendisinin bağırsaktan vücuda geçişi anlatılıyor. Reçineler bağırsakta ilacın emilebilen miktarını azaltabilir.', 'Böylece vücudun karşılaştığı ezetimib miktarı azalabilir. Bir sonraki cümlede ise emilimi azalan madde değişiyor ve ilacın kolesterol üzerindeki etkisine geçiliyor.'],
['Peki, ezetimib bağırsakta hangi maddelerin emilimini engelliyor?', 'Ezetimibin hedeflediği maddelerin ortak özelliği ne?', 'Kolesterol ve bitkisel steroller aynı madde grubuna girer. İkisi de bağırsak boşluğundan hücreye alınırken NPC1L1 taşıyıcısından yararlanır.', 'Ezetimib bu taşıyıcıyı baskılayınca her iki kaynaktan sterol alımı azalır. Soruda aranan grup sterollerdir.'],
['Hem kolesterolün hem de bitkisel sterollerin emilimini azaltır.', 'Tek bir ilaç iki maddeyi nasıl etkiler?', 'Kolesterol ve bitkisel steroller farklı moleküllerdir. Bağırsak hücresine girişte ortak bir taşıma basamağını kullanırlar.', 'Ezetimib bu ortak basamağı yavaşlatır. Bu nedenle bağırsakta aynı miktarda sterol bulunsa bile hücreye geçen miktar azalır.'],
['Bitkisel sterollere fitosterol de denir.', 'Fitosterol sözcüğü neyi ifade eder?', 'Fito, bitki kökenini belirtir. Fitosterol, bitkilerde bulunan sterollerin ortak adıdır.', 'Dersin devamında fitosterol emiliminden söz edildiğinde, besinlerle gelen bu moleküllerin bağırsak hücresine alınmasını düşün.']
],
141: [
['Ezetimib sterollerin bağırsak hücresine girişinde görev alan bir taşıyıcı proteini engeller.', 'Ezetimib hangi geçişi yavaşlatıyor?', 'Bağırsak boşluğundaki kolesterolün emilmesi için önce bağırsak duvarını döşeyen hücreye girmesi gerekir. Hücrenin boşluğa bakan yüzündeki NPC1L1 proteini bu alıma yardım eder.', 'Ezetimib bu proteinin işlevini baskılar. Hücreye daha az kolesterol girince bağırsaktan karaciğere taşınan kolesterol miktarı da azalır.'],
['Bu proteinin adı Niemann-Pick C bir benzeri bir, NPC bir L bir.', 'NPC1L1 hangi yapının adı?', 'Sesli derste harf ve rakamlarla okunan NPC1L1, bir önceki cümledeki taşıyıcı proteindir. İnce bağırsak hücresinin besinlerle temas eden yüzünde bulunur.', 'Bu adı gördüğünde sırayla yerini ve işlevini hatırla. Bağırsak yüzeyinde sterollerin hücreye alınmasına aracılık eder. Ezetimibin hedefi bu proteindir.'],
['Hocamız adını ezberlemekten çok hedefin bir taşıyıcı olduğunu bilmeni önemsiyor.', 'Taşıyıcı olduğunu bilmek neyi açıklıyor?', 'Taşıyıcı, bir maddenin hücreye girişine aracılık eden proteindir. Burada taşınan madde kolesterol, onu alan yapı bağırsak hücresidir.', 'Bu ilişkiyi kurunca ilacın etkisini çıkarabilirsin. Taşıyıcının çalışması azalırsa hücreye alınan kolesterol miktarı da azalır.'],
['Kolesterolün bağırsağa iki yoldan geldiğini düşün.', 'İki yol nerede birleşiyor?', 'Yiyeceklerdeki kolesterol sindirimle ince bağırsağa ulaşır. Karaciğerin safraya verdiği kolesterol de safra bağırsağa boşalınca aynı ortamda bulunur.', 'Burada iki farklı kaynak var. İkisinden gelen kolesterol de emilebilmek için bağırsak yüzeyindeki aynı taşıma basamağından yararlanabilir.'],
['Bir kısmı yediklerimizle gelir.', '“Bir kısmı” neyin bir kısmı?', 'Kastedilen, bağırsak boşluğundaki toplam kolesterolün besinlerden gelen payıdır. Besinin içindeki kolesterol sindirim kanalına girdiğinde henüz vücuda emilmiş sayılmaz.', 'Emilim için bağırsak hücresine alınması gerekir. Besinle alınan miktar ile vücuda geçen miktar bu yüzden farklı olabilir.'],
['Bir kısmı da safrayla bağırsağa atılır ve buradan geri emilebilir.', 'Atılan kolesterol nasıl geri dönebiliyor?', 'Karaciğer kolesterolün bir bölümünü safraya verir. Safra ince bağırsağa boşaldığında bu kolesterol bağırsak boşluğuna geçmiş olur.', 'Henüz dışkıyla vücuttan uzaklaşmadığı için bağırsak hücresi onu yeniden alabilir. Geri emilim denmesinin nedeni, kolesterolün vücuttan bağırsağa gelip tekrar vücuda geçmesidir.'],
['Peki, kişi besinlerle hiç kolesterol almazsa ezetimib yine işe yarar mı?', 'Besin kaynağı ortadan kalkınca ne kalır?', 'Evet. Karaciğerin safraya verdiği kolesterol ince bağırsağa ulaşmaya devam eder. Dolayısıyla bağırsak hücresinin alabileceği kolesterol hâlâ vardır.', 'Ezetimib safradan gelen kolesterolün de hücreye alınmasını azaltır. İlacın etki gösterebilmesi için o öğünde kolesterol yenmesi gerekmez.'],
['Evet, çünkü safrayla gelen kolesterol hâlâ bağırsaktadır.', '“Evet” hangi sorunun yanıtı?', 'Besinlerden kolesterol gelmese bile ezetimibin etkisini sürdürebileceği söyleniyor. Karaciğerden çıkan safra, vücutta zaten bulunan kolesterolü bağırsağa getirir.', 'Bu kolesterol yeniden emilebildiği için ilacın baskılayabileceği bir geçiş hâlâ vardır.'],
['Ezetimib aynı taşıyıcıyı engelleyerek bu kolesterolün de geri emilimini azaltır.', '“Aynı taşıyıcı” ve “bu kolesterol” neyi gösteriyor?', 'Taşıyıcı NPC1L1, söz edilen kolesterol ise safrayla bağırsağa gelen kolesteroldür. NPC1L1 besinlerden gelen kolesterolü de hücreye alır.', 'Ezetimibin etkisi bu iki kaynağın birleştiği hücre yüzeyinde ortaya çıkar. Safraya verilmiş kolesterolün daha küçük bir bölümü vücuda geri döner.']
]},
[mantar]: {52:[
['Karaciğerde bazı ilaçların parçalanmasında sitokrom P dört yüz elli sisteminin bir üyesi görev alır.', 'Sitokrom P450 sistemi ne yapar?', 'P450, karaciğerde ilaçların kimyasal olarak değiştirilmesine katılan bir enzim ailesidir. Bu ailenin ilaç metabolizmasına katılan üyelerinden biri CYP3A4’tür.', 'Bir üyenin çalışması yavaşladığında özellikle o enzime bağımlı ilaçların vücuttan temizlenmesi yavaşlayabilir.'],
['Bu enzimin adı CYP üç A dörttür.', 'CYP3A4 burada hangi enzimi gösteriyor?', 'CYP3A4, insan karaciğerinde bazı ilaçların metabolizmasına katılan P450 enzimlerinden biridir. Burada hastanın kullandığı ilaçların nasıl parçalandığı anlatılıyor.', 'Vorikonazol bu enzimi baskılayabilir. Etkileşimi anlamak için diğer ilacın parçalanmasında CYP3A4’ün ne kadar rol aldığını bilmek gerekir.'],
['Vorikonazol olağan tedavi dozlarında bile insandaki bu enzimi baskılar.', 'Olağan doz vurgusu neden önemli?', 'Buradaki enzim insanın CYP3A4 enzimidir. Vorikonazol tedavi amacıyla verilen miktarlarda da bu enzimin çalışma hızını azaltabilir.', 'Bu yüzden başka bir ilacın metabolizmasının yavaşlaması için vorikonazolün aşırı dozda alınmış olması gerekmez.'],
['Enzim daha yavaş çalışınca parçaladığı ilaçların kandaki düzeyi yükselebilir.', 'İlacın kandaki miktarı neden artabilir?', 'Her dozla vücuda ilaç girer. İki doz arasında karaciğer bunun bir bölümünü parçalar. CYP3A4 baskılanırsa bu enzime bağımlı ilacın daha azı aynı sürede parçalanır.', 'Sonraki doz geldiğinde önceki dozdan daha fazla ilaç kalmış olabilir. Böylece alınan doz değişmese bile kandaki düzey yükselebilir.'],
['Örneğin hasta zaten takrolimus kullanıyor olsun.', 'Takrolimus örneğinde önce neyi bilmeliyiz?', 'Takrolimus, parçalanmasında CYP3A4’ün rol aldığı ilaçlardan biridir. Örneğin başlangıcında hasta bu ilacı kullanırken karaciğeri de onu metabolize etmektedir.', 'Sonraki adımda vorikonazol eklenir. Değişen unsur, takrolimusu parçalayan enzimin çalışma hızıdır.'],
['Tedaviye vorikonazol eklenince takrolimusun aynı dozu artık kanda daha yüksek bir düzeye yol açabilir.', 'Aynı doz takrolimus neden daha yüksek düzey oluşturur?', 'Doz, dışarıdan verilen miktardır. Kandaki düzeyi ise verilen miktarla birlikte vücudun takrolimusu ne hızla uzaklaştırdığı belirler.', 'Vorikonazol CYP3A4’ü baskılayınca takrolimus daha yavaş parçalanabilir. Bir sonraki dozdan önce kanda kalan takrolimus miktarı artabilir.'],
['Doz azaltma gereği buradan gelir.', '“Buradan” hangi değişikliğe gönderme yapıyor?', 'Önceki cümlede takrolimusun daha yavaş parçalanması anlatıldı. Aynı miktarda ilaç verildiğinde kan düzeyi eskisinden yüksek olabilir.', 'Dozun yeniden değerlendirilmesinin amacı aşırı ilaç maruziyetini önlemektir. Buradaki gerekçe takrolimusun kan düzeyindeki değişimdir.'],
['Siklosporin kullanan hastada da aynı etkileşimi hesaba katmalısın.', 'Takrolimus ile siklosporinin ortak noktası ne?', 'Her iki ilacın da parçalanmasında CYP3A4 rol alır. Vorikonazol eklendiğinde bu enzimin etkinliği azalabilir.', 'Bu nedenle siklosporinin de kan düzeyi yükselebilir. Ortak olan etkileşimin yönüdür. Düzeyin ne kadar değişeceği her ilaç için ayrı değerlendirilir.'],
['Ders notunda dozunun azaltılması gereken ilaçlar arasında statinler de yer alır.', 'Hangi statinler için bu etkileşim önem kazanır?', 'Özellikle parçalanması CYP3A4’e bağlı statinler etkilenebilir. Vorikonazol bu enzimi baskıladığında statinin kandaki miktarı artabilir.', 'Statinlerin metabolizma yolları farklıdır. Bu cümleden tüm statinlerde aynı doz değişikliğinin uygulanacağı sonucu çıkarılamaz.'],
['Statinleri, baskıladıkları enzimin adıyla HMG-CoA redüktaz inhibitörleri olarak da görebilirsin.', 'Burada neden ikinci bir enzim adı geçiyor?', 'HMG-CoA redüktaz kolesterol sentezinde görev alır. Statinler bu enzimi baskılayarak kolesterol yapımını azaltır.', 'Önceki cümlelerdeki CYP3A4 ise bazı statinlerin parçalanmasına katılır. Bir enzim ilacın etkisini, diğeri ilacın vücutta nasıl işlendiğini açıklar.']
]}};
export function cumleNotu(key:string,s:Satir) {
  const ders = cumleDersleri[key];
  if(ders){
    const kayit=ders[s.i]?.[s.c];
    if(kayit && kayit[0]===s.metin.trim()) return {soru:kayit[1],anlam:kayit[2],neden:kayit[3]};
    return;
  }
  const kayit = notlar[key]?.[s.i]?.find(([metin])=>sade(metin)===sade(s.metin.trim()));
  if (kayit) return {soru:kayit[1], anlam:kayit[2], neden:kayit[3]};
}

// Yalnız seçilen cümlede geçen ifadeler. Bu açıklamalar özgün cümle notu sayılmaz.
const ifadeler: [RegExp,string,string][] = [
[/^biyoyararlanim/, 'Biyoyararlanım', 'Verilen dozun ne kadarının değişmeden genel dolaşıma ulaştığını gösterir. Ağızdan alınan ilacın bağırsaktan geçişi ve karaciğerde ilk geçişte parçalanması bu oranı etkiler.'],
[/^geri emil/, 'Geri emilim', 'Vücuttan bir boşluğa aktarılmış madde tekrar vücuda alınır. Geri emilim azalırsa o maddenin daha büyük bir kısmı boşlukta kalır.'],
[/^emilim|^emilir|^emilmez/, 'Emilim', 'Madde uygulandığı yerden vücuda geçer. Bağırsakta bulunan miktarın yalnız bir bölümü bağırsak duvarını geçebilir.'],
[/^proteinlere baglan|^proteine baglan/, 'Proteine bağlanma', 'Kanda ilacın bir bölümü proteinlere bağlı, bir bölümü serbest halde bulunur. Bağlı ve serbest kısımlar arasında geçiş olabilir.'],
[/^yari om/, 'Yarı ömür', 'İlaç düzeyinin başlangıç değerinin yarısına inmesi için geçen süredir. Süre uzadığında ilacın düzeyi daha yavaş düşer.'],
[/^inhib|^baskila|^engelle/, 'Baskılama', 'Hedefin yaptığı iş azalır. Hedef bir enzimse yürüttüğü reaksiyon yavaşlar. Bir taşıyıcıysa taşıdığı maddenin geçişi azalır.'],
[/^sentez/, 'Sentez', 'Hücre daha basit maddeleri bir dizi işlemle ürüne dönüştürür. Bu basamaklardan biri yavaşlarsa sonraki basamaklara daha az ara ürün ulaşabilir.'],
[/^ldl reseptor/, 'LDL reseptörü', 'Hücre yüzeyinde LDL parçacığını tanır ve hücre içine alınmasına aracılık eder. Karaciğerde işlevsel reseptör sayısı artarsa kandan daha çok LDL temizlenebilir.'],
[/^ldl$/, 'LDL', 'Kolesterolü kanda taşıyan parçacıklardan biridir. LDL kolesterol değeri bu parçacıkların taşıdığı kolesterol miktarını ifade eder.'],
[/^trigliserit/, 'Trigliserit', 'Yağ asitlerinin depolandığı bir yağ türüdür. Kanda taşınabilmek için şilomikron ve VLDL gibi parçacıkların içine paketlenir.'],
[/^silomikron/, 'Şilomikron', 'Bağırsak hücresinin besinlerden aldığı yağları taşıma için paketlediği parçacıktır. Önce lenfe, ardından kana geçer.'],
[/^vldl$/, 'VLDL', 'Karaciğerin trigliseritleri kana göndermek için oluşturduğu parçacıktır. Dokulara trigliserit verdikçe parçacığın bileşimi değişir.'],
[/^ateroskler|^plak/, 'Damar plağı', 'Damar duvarında yağ ve hücrelerin biriktiği bölgedir. Büyümesi kanın geçtiği alanı daraltabilir. Yüzeyinin bozulması pıhtı oluşumuna zemin hazırlayabilir.'],
[/^ergosterol/, 'Ergosterol', 'Mantar hücresinin zarında bulunan bir steroldür. Zarın düzenini ve maddelerin kontrollü geçişini korumaya yardım eder.'],
[/^fungistatik/, 'Fungistatik etki', 'Mantarın çoğalması durur veya yavaşlar. Canlı kalan mantarların temizlenmesinde bağışıklık yanıtı önem taşır.'],
[/^fungisid|^fungusit/, 'Fungisid etki', 'İlacın etkisiyle canlı mantar hücrelerinin sayısı azalır. Buradaki ölçüt hücrelerin canlılığını kaybetmesidir.'],
[/^nefrotoks/, 'Nefrotoksisite', 'İlacın böbrekte hasar oluşturabilmesidir. Böbreğin süzme veya maddeleri geri alma işlevleri etkilenebilir.'],
[/^hepatotoks/, 'Hepatotoksisite', 'İlacın karaciğerde hasara yol açabilmesidir. Hücre hasarı olduğunda karaciğer enzimlerinin kandaki düzeyi yükselebilir.'],
];
export function cumleIfadeleri(s:Satir){
  const kelimeler=sade(s.metin).split(/[^a-z0-9]+/).filter(Boolean);
  const eslesen = new Map<string,string>();
  for(let i=0;i<kelimeler.length;i++){
    const iki=kelimeler.slice(i,i+2).join(' ');
    const cift=ifadeler.find(([re])=>re.source.includes(' ') && re.test(iki));
    const sec=cift ?? ifadeler.find(([re])=>re.test(kelimeler[i]));
    if(sec) eslesen.set(sec[1],sec[2]);
    if(cift) i++;
  }
  return [...eslesen];
}

// Bölüm notunda seçili ifadeye doğrudan değinen adımı bul. Eşitlikte tahmin etme.
export function ilgiliAdim(s:Satir,adimlar:string[]){
  const izler=(metin:string)=>new Set(sade(metin).split(/[^a-z0-9]+/)
    .filter(t=>/^(ldl|hdl|cyp|vldl)$/.test(t) || (t.length>=5 &&
      !/^(hangi|nasil|neden|sonra|birlik|ilac|tedavi|hasta|durum|zaman|burad|diger|olarak|boyle|etki|kullan|olabi|gerek|onem|dikkat|cunku|bunun|artar|azal)/.test(t)))
    .map(t=>t.slice(0,6)));
  const secili=izler(s.metin);
  const sirali=adimlar.map(metin=>({metin,puan:[...izler(metin)].filter(x=>secili.has(x)).length}))
    .sort((a,b)=>b.puan-a.puan);
  if(sirali[0]?.puan>=2 && sirali[0].puan>(sirali[1]?.puan??0)) return sirali[0].metin;
}
