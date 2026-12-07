'use client'

import { SiGooglegemini } from "react-icons/si";
import Marquee from "react-fast-marquee";
import { useState, useEffect } from "react";
import { works } from "@/data/work";
import { techStackList } from "@/data/techStack";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useScroll, useMotionValueEvent, useTransform } from 'framer-motion';
import axios from "axios";
import ReactLenis from 'lenis/react';
import { ArticleType as ArticleListItem } from '@/types/Article';
import { IoIosArrowDown, IoMdShare } from "react-icons/io";
import Footer from "@/components/Footer";
import ActivityWave from "@/components/ActivityWave";

function page() {

  const [allArticles, setAllArticles] = useState<ArticleListItem[] | []>([]);
  const [openTechStackItems, setOpenTechStackItems] = useState<number[]>([]);
  const router = useRouter();

  useEffect(() => {
    const fetchAllArticles = async () => {
      try {
        const res = await axios.get(`/api/article`);
        setAllArticles(res.data);
      } catch (err) {
        console.log(err);
      }
    }

    fetchAllArticles();
  }, []);

  const titles = [
    "FULL STACK WEB DEVELOPMENT",
    "DEVOPS",
    "AI/ML",
    "SYSTEM DESIGN",
    "CINEMATOGRAPHY",
    "SOUND DESIGNING"
  ];

  return (
    <ReactLenis root options={{
      lerp: 0.1,
      duration: 1.2,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
      orientation: "vertical",
      gestureOrientation: "vertical"
    }}>

      <div className={`w-full h-auto flex flex-col justify-start items-center relative overflow-hidden`}>

        {/* hero section */}
        <div className={`w-full z-10 h-screen fixed top-0 flex justify-center items-center`}>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1, duration: 1.4, ease: "easeInOut" }} className={`w-full select-none absolute top-6 text-center text-white font-Red-Hat-Display tracking-[0.3rem] text-[10px] md:text-sm`}>ISUDIPTODAS</motion.p>

          {/* blue strips */}
          <div className={`w-full bg-black h-full grid grid-cols-7 items-end`}>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, ease: "easeInOut" }} className={`w-full h-full bg-linear-to-t from-[#0012ff] via-[#001e8c] to-black`} />
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, ease: "easeInOut" }} className={`w-full h-[70%] bg-linear-to-t from-[#0012ff] via-[#001e8c] to-black`} />
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, ease: "easeInOut" }} className={`w-full h-[60%] bg-linear-to-t from-[#0012ff] via-[#001e8c] to-black`} />
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, ease: "easeInOut" }} className={`w-full h-1/2 bg-linear-to-t from-[#0012ff] via-[#001e8c] to-black`} />
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, ease: "easeInOut" }} className={`w-full h-[60%] bg-linear-to-t from-[#0012ff] via-[#001e8c] to-black`} />
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, ease: "easeInOut" }} className={`w-full h-[70%] bg-linear-to-t from-[#0012ff] via-[#001e8c] to-black`} />
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, ease: "easeInOut" }} className={`w-full h-full bg-linear-to-t from-[#0012ff] via-[#001e8c] to-black`} />
          </div>

          <div className={`w-full h-auto absolute top-[40%] lg:top-1/2 flex flex-col justify-center items-center gap-8`}>
            <motion.p initial={{ opacity: 0, filter: "blur(20px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ delay: 0.6, duration: 1.4, ease: "easeInOut" }} className={`w-full select-none text-center text-white font-Red-Hat-Display px-5 md:px-10 xl:px-20 text-sm md:text-lg lg:text-sm xl:text-lg`}>From frontend experiences and backend architecture to deployment pipelines, cloud infrastructure, and intelligent features, I handle the complete engineering lifecycle </motion.p>

            <div className={`w-full h-auto flex justify-center items-center`}>
              <Marquee speed={70} >
                {titles.map((item, index) => {
                  return <motion.span initial={{ opacity: 0, filter: "blur(20px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ delay: 0.6, duration: 1.4, ease: "easeInOut" }} key={index} className={`text-white py-3 text-4xl xl:text-6xl font-Hatton-Medium flex`}>{item} <SiGooglegemini className="mx-5" /></motion.span>
                })}
              </Marquee>
            </div>

            <div className={`w-full flex justify-center items-center`}>
              <motion.p initial={{ filter: "blur(20px)", opacity: 0 }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ delay: 0.6, duration: 1.4, ease: "easeInOut" }} className={`w-auto text-[10px] md:text-sm select-none rounded-full bg-white/20 backdrop-blur-sm text-white font-Red-Hat-Display font-semibold px-4 py-1`}>Blending tech & creativity</motion.p>
            </div>
          </div>
        </div>

        {/* main section */}
        <div className={`w-full z-30 h-auto flex flex-col justify-start items-center`}>
          <div className={`w-full h-screen bg-transparent`} />

          {/* tech stack */}
          <div className={`w-full h-auto pb-10 flex flex-col justify-start items-center pt-10 md:pt-16 bg-white rounded-t-4xl`}>
            <motion.h1 initial={{ filter: "blur(20px)" }} whileInView={{ filter: "blur(0px)" }} transition={{ delay: 0.3, duration: 0.4, ease: "easeInOut" }} viewport={{ once: true }} className={`w-full text-center px-5 text-black font-Horizon text-2xl md:text-4xl xl:text-6xl`}>TECH STACK WORKED WITH</motion.h1>

            <div className={`w-full px-3 lg:px-6 h-auto mt-5 md:mt-10 grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 justify-items-center gap-4`}>
              {techStackList.map((item, index) => {
                const isOpen = openTechStackItems.includes(index);

                return <motion.div initial={{ filter: "blur(20px)" }} whileInView={{ filter: "blur(0px)" }} transition={{ delay: 0.3, duration: 0.4, ease: "easeInOut" }} viewport={{ once: true }} key={index} className={`w-full rounded-xl bg-[#e4e4e4] flex flex-col justify-start items-center py-2 pt-5 px-5`}>
                  <div className={`w-full md:hidden`}>
                    <button type="button" aria-expanded={isOpen} aria-controls={`tech-stack-items-${index}`} onClick={() => setOpenTechStackItems((items) => isOpen ? items.filter((itemIndex) => itemIndex !== index) : [...items, index])} className={`relative w-full text-center font-Red-Hat-Display font-bold text-lg pb-4 cursor-pointer`}>
                      {item.title}
                      <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.25, ease: "easeInOut" }} className={`absolute right-0 top-1`}>
                        <IoIosArrowDown />
                      </motion.span>
                    </button>
                    <div id={`tech-stack-items-${index}`} aria-hidden={!isOpen}>
                      <AnimatePresence initial={false}>
                        {isOpen && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: "easeInOut" }} className={`w-full overflow-hidden`}>
                          <p className={`w-full text-center font-Red-Hat-Display text-sm border-t border-t-zinc-400 pt-5 pb-4 px-4`}>{item.items}</p>
                        </motion.div>}
                      </AnimatePresence>
                    </div>
                  </div>
                  <div className={`hidden w-full md:flex flex-col justify-start items-center`}>
                    <p className={`w-full text-center font-Red-Hat-Display font-bold text-lg border-b border-b-zinc-400 pb-4`}>{item.title}</p>
                    <p className={`w-full text-center font-Red-Hat-Display text-sm pt-5 pb-4 px-4`}>{item.items}</p>
                  </div>
                </motion.div>
              })}
            </div>
          </div>

          {/* selected works */}
          <div className={`w-full bg-white h-auto flex flex-col justify-start items-center pt-10 pb-10`}>
            <motion.h1 initial={{ filter: "blur(20px)" }} whileInView={{ filter: "blur(0px)" }} transition={{ delay: 0.3, duration: 0.4, ease: "easeInOut" }} viewport={{ once: true }} className={`w-full text-center px-5 text-black font-Horizon text-2xl md:text-4xl xl:text-6xl`}>SELECTED WORKS</motion.h1>

            <div className={`w-full px-3 lg:px-6 h-auto mt-5 md:mt-10 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 justify-items-center gap-4`}>
              {works.map((item, index) => {
                return <motion.div onClick={() => router.push(item.link)} initial={{ filter: "blur(20px)" }} whileInView={{ filter: "blur(0px)" }} transition={{ delay: 0.3, duration: 0.4, ease: "easeInOut" }} viewport={{ once: true }} key={index} className={`w-full rounded-2xl bg-[#e4e4e4] flex flex-col justify-start items-center pb-3 cursor-pointer`}>
                  <div className={`w-full h-56 rounded-2xl overflow-hidden bg-black`}> <img src={item.image} className={`w-full h-full object-cover opacity-50`} /> </div>
                  <p className={`w-full select-none text-center font-Red-Hat-Display font-bold text-lg py-5`}>{item.title}</p>
                  <p onClick={() => router.push(item.link)} className={`w-[90%] lg:w-[95%] active:opacity-75 hover:opacity-80 duration-150 ease-in-out ${item.link ? "bg-linear-to-r from-[#0012ff] to-[#001e8c] text-white font-semibold cursor-pointer" : "bg-gray-400 text-zinc-900 font-semibold cursor-default pointer-events-none"} px-3 py-3 rounded-xl select-none text-white font-Red-Hat-Display text-sm text-center`}>{item.link ? "Explore" : "Coming Soon"}</p>
                </motion.div>
              })}
            </div>
          </div>

          {/* activity section */}
          <div className="w-full flex justify-center items-center bg-white">
            <ActivityWave href="/activity" />
          </div>

          {/* featured articles */}
          <div className={`w-full py-10 bg-[#080808] h-auto flex flex-col justify-start items-center pt-16 pb-10`}>
            <h1 className={`w-full text-center px-5 text-white font-Horizon text-2xl md:text-4xl xl:text-6xl`}>FEATURED ARTICLES</h1>

            <div className={`w-full px-3 lg:px-6 h-auto mt-5 md:mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 justify-items-center gap-4`}>
              {allArticles.length > 0 && allArticles.map((item, index) => {
                return <div key={index} className={`w-full ${item.featured ? "block" : "hidden"} rounded-xl bg-white px-4 pb-3 flex flex-col justify-between items-center`}>
                  <p className={`w-full pt-3 text-start font-Red-Hat-Display select-none font-bold text-lg text-black`}>{item.title}</p>

                  <div className={`w-full mt-3 flex justify-between items-center py-2 gap-5`}>
                    <p onClick={() => router.push(`/articles/${item.slug}`)} className={`w-full rounded-full cursor-pointer text-center select-none bg-black active:opacity-70 duration-150 ease-in-out text-white text-sm px-4 py-3`}>Read now</p>
                    <p onClick={() => navigator.clipboard.writeText(`https://www.isudiptodas.online/articles/${item.slug}`)} className={`w-auto rounded-full bg-[#0012ff] active:bg-[#020fb8] duration-150 ease-in-out text-white p-3`}><IoMdShare /></p>
                  </div>
                </div>
              })}
            </div>

            <p onClick={() => router.push('/articles')} className={`w-auto bg-white text-black active:opacity-75 duration-200 ease-in-out cursor-pointer text-[12px] select-none rounded-full mt-7 px-4 py-2`}>View all</p>

          </div>

          {/* footer */}
          <Footer />
          <div className={`bg-[#080808] w-full h-auto flex justify-center items-center pb-6`}>
            <p className={`w-full text-center font-Red-Hat-Display text-white text-[8px] md:text-[10px] opacity-70`}>Designed and developed by Sudipto</p>
          </div>
        </div>

        {/* blue glow */}
        <div className={`w-[400px] h-[400px] lg:w-[800px] lg:h-[600px] pointer-events-none absolute -bottom-96 lg:-bottom-[550px] blur-[120px] z-30 bg-linear-to-t from-[#0012ff] to-[#001e8c]`} />
      </div>
    </ReactLenis>
  )
}

export default page




