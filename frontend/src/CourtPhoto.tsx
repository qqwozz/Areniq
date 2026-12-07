import "./court-photo.css";

export const widePhotoMedia = "(min-width: 1000px) and (min-aspect-ratio: 4/3)";

type CourtPhotoProps = {
  desktopImage: string;
  mobileImage: string;
  sport?: string;
};

export function CourtPhoto({ desktopImage, mobileImage, sport }: CourtPhotoProps) {
  return (
    <picture>
      <source media={widePhotoMedia} srcSet={desktopImage} />
      <img className="court__photo" data-sport={sport} src={mobileImage} alt="" draggable={false} fetchPriority="high" />
    </picture>
  );
}
