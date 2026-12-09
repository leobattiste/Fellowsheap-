import * as React from "react";

interface ArtCollageProps {
  primaryImage: string;
  secondaryImage: string;
  primaryAlt?: string;
  secondaryAlt?: string;
}

export function ArtCollage({ primaryImage, secondaryImage, primaryAlt = "", secondaryAlt = "" }: Readonly<ArtCollageProps>) {
  return (
    <figure className="relative mx-auto w-full max-w-[580px] pb-[9%] pr-[13%]">
      <div className="overflow-hidden rounded-card bg-sage-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={primaryImage} alt={primaryAlt} width={1200} height={1400} fetchPriority="high" className="aspect-[5/6] w-full object-cover object-center" />
      </div>
      <div className="absolute bottom-0 right-0 w-[49%] overflow-hidden rounded-[14px] border-[5px] border-cream bg-sage-100 sm:border-[7px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={secondaryImage} alt={secondaryAlt} width={800} height={650} className="aspect-[5/4] w-full object-cover object-center" />
      </div>
    </figure>
  );
}
