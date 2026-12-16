"use client";

import { useScrollAnimation } from "@/components/hooks/useScrollAnimation";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { ShoppingBag, Image as ImageIcon, Shirt, Wand2, Type, UserCircle } from "lucide-react";

export default function PopularUses() {
  const { ref, isVisible } = useScrollAnimation();
  const t = useTranslations('popular_uses');
  
  const uses = [
    {
      icon: ShoppingBag,
      title: t('uses.ecommerce.title'),
      description: t('uses.ecommerce.description'),
      image: '/imgs/popularcases/1.png'
    },
    {
      icon: ImageIcon,
      title: t('uses.restoration.title'),
      description: t('uses.restoration.description'),
      image: '/imgs/popularcases/2.webp'
    },
    {
      icon: Shirt,
      title: t('uses.tryon.title'),
      description: t('uses.tryon.description'),
      image: '/imgs/popularcases/3.webp'
    },
    {
      icon: Wand2,
      title: t('uses.background.title'),
      description: t('uses.background.description'),
      image: '/imgs/popularcases/4.webp'
    },
    {
      icon: Type,
      title: t('uses.text_editing.title'),
      description: t('uses.text_editing.description'),
      image: '/imgs/popularcases/5.webp'
    },
    {
      icon: UserCircle,
      title: t('uses.avatar.title'),
      description: t('uses.avatar.description'),
      image: '/imgs/popularcases/6.png'
    }
  ];

  return (
    <section 
      ref={ref}
      id="popular-uses"
      className={`py-12 md:py-24 bg-background relative overflow-hidden transition-all duration-1000 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-20'
      }`}
    >
      <div className="absolute inset-0 hero-gradient opacity-90"></div>
      <div className="absolute inset-0 bg-gradient-to-br from-lime-200/5 via-transparent to-yellow-200/5"></div>
      
      <div className="container mx-auto px-4 md:px-6 max-w-[1600px] relative z-10">
        <div className="text-center mb-12 md:mb-16">
          <h2 className="text-5xl md:text-6xl lg:text-7xl font-bold mb-6 text-white">
            {t('title')}
          </h2>
          <p className="text-xl text-foreground max-w-4xl mx-auto leading-relaxed">
            {t('description')}
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-6 w-full">
          {uses.map((use, index) => (
            <div 
              key={index} 
              className={`gradient-card rounded-2xl overflow-hidden backdrop-blur-md transition-all duration-500 hover:shadow-2xl hover:scale-105 ${
                isVisible 
                  ? 'opacity-100 translate-y-0' 
                  : 'opacity-0 translate-y-16'
              }`}
              style={{ 
                transitionDelay: isVisible ? `${index * 100}ms` : '0ms' 
              }}
            >
              <div className="p-6 pb-4">
                <div className="flex items-start gap-4 mb-3">
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gradient-to-br from-lime-500 to-yellow-500 flex items-center justify-center">
                    <use.icon className="w-5 h-5 text-black" />
                  </div>
                </div>
                
                <h3 className="text-lg md:text-xl font-bold text-foreground mb-3">
                  {use.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                  {use.description}
                </p>
              </div>
              
              {/* Image Section */}
              <div className="relative w-full h-48 bg-gradient-to-br from-gray-800 to-gray-900">
                <Image
                  src={use.image}
                  alt={use.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 33vw, 400px"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
