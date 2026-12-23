import { NextResponse } from 'next/server';

export const revalidate = 3600; // Cache για 1 ώρα

export async function GET() {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;

  if (!apiKey || !placeId) {
    return NextResponse.json(
      { rating: null, userRatingCount: null, reviews: [] },
      { status: 200 }
    );
  }

  try {
    const endpoint = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;

    const res = await fetch(endpoint, {
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'rating,userRatingCount,reviews',
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { rating: null, userRatingCount: null, reviews: [] },
        { status: 200 }
      );
    }

    const data = await res.json();

    const reviews = Array.isArray(data.reviews)
      ? data.reviews.map((rev: any) => ({
          author: rev?.authorAttribution?.displayName || 'Google User',
          rating: typeof rev?.rating === 'number' ? rev.rating : null,
          text: rev?.text?.text || rev?.originalText?.text || '',
          relativeTime: rev?.relativePublishTimeDescription || '',
        }))
      : [];

    return NextResponse.json({
      rating: typeof data.rating === 'number' ? data.rating : null,
      userRatingCount:
        typeof data.userRatingCount === 'number' ? data.userRatingCount : null,
      reviews,
    });
  } catch {
    return NextResponse.json(
      { rating: null, userRatingCount: null, reviews: [] },
      { status: 200 }
    );
  }
}
