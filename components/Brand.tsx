import Image from 'next/image';

export default function Brand() {
  return (
    <div className="brand" translate="no">
      <Image src="/mark.svg" width={42} height={38} alt="" unoptimized loading="eager" />
      Агент-Учёт <span>ERP</span>
    </div>
  );
}
