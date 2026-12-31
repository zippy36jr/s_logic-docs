using System;
using System.Collections.Generic;
using System.Linq;
using Sandbox;

//
// An example of a function pack for S&Script, the programming language of S&Logic.
// Copy this addon, give the class, the folder and the project your own names, and change the contents of Add.
//

public sealed class MyScriptPack : SlScriptPack
{
	/// <summary>Players see this next to your functions in the editor.</summary>
	public override string Title => "My S&Script Pack";

	public override void Add( SlWords w )
	{
		w.Group = "My functions";

		// 1. A function: its signature, its description, and the code it runs.
		//    m is the chip that runs it, a holds the arguments. Numbers are passed and returned as double.
		w.F( "triple(x: number) -> number", "Multiplies a number by three", ( m, a ) => (double)a[0] * 3d );

		// 2. Optional parameters have a ? and are null when left out.
		w.F( "greet(name: text, times?: number) -> text", "Returns a greeting", ( m, a ) => Greet( (string)a[0], a[1] is null ? 1 : (int)(double)a[1] ) );

		// 3. A property of a value, used as e.big. With ( ) in the signature it would be a method, such as e.jump(100)
		w.F( "entity.big -> number", "1 when the entity is larger than 100 inches", ( m, a ) => SlWorld.Need( a[0] ).GetBounds().Size.Length > 100f ? 1d : 0d );

		// 4. Changing something: always use SlWorld.Mine, so players can only change their own entities.
		w.F( "entity.jump(speed: number)", "Launches an entity you own upwards", ( m, a ) => Jump( m, a[0], (double)a[1] ) );

		// 5. A function that takes another function.
		w.F( "twice(do: fn)", "Calls a function twice", ( m, a ) => { m.Call( a[0], 1d ); m.Call( a[0], 2d ); return null; } );

		// 6. An event. Fire it from your own code with: SlScriptLib.Fire( "fanfare", new object[] { "text" } );
		w.Event( "fanfare(words: text)", "When a chip calls fanfare()" );
		w.F( "fanfare(words: text)", "Runs `on fanfare` in every chip", ( m, a ) => { SlWorld.Limit( m, "fanfare", 5 ); SlScriptLib.Fire( "fanfare", new object[] { a[0] } ); return null; } );

		// 7. A new type, with an operator that works on it.
		w.Kind( "money", "money", x => x is MyMoney, x => $"${((MyMoney)x).Amount:0.00}" );
		w.F( "money(amount: number) -> money", "An amount of money", ( m, a ) => new MyMoney { Amount = (double)a[0] } );
		w.F( "money.amount -> number", "The amount as a number", ( m, a ) => ((MyMoney)a[0]).Amount );
		w.Pair( "+", "money", "money", "money", ( l, r ) => new MyMoney { Amount = ((MyMoney)l).Amount + ((MyMoney)r).Amount } );

		// 8. No C# needed: functions written in S&Script itself. Players load them with: use "shapes"
		w.Library( "shapes", "Areas of simple shapes", """
function circleArea(radius: number): number return PI * radius ^ 2 end
function boxArea(size: vec2): number return size.x * size.y end
""" );

		// 9. Clean up what your functions created for a chip.
		w.OnClose( m => { } );
	}

	static string Greet( string name, int times ) => string.Concat( Enumerable.Repeat( $"Hello {name}! ", Math.Clamp( times, 1, 10 ) ) ).Trim();

	static object Jump( SlMachine m, object what, double speed )
	{
		var go = SlWorld.Mine( m, what );
		var body = SlLibThings.Body( go );
		if ( !body.IsValid() ) throw new Exception( "This can't jump" );
		body.Velocity += Vector3.Up * (float)Math.Clamp( speed, 0d, 2000d );
		return null;
	}
}

public sealed class MyMoney
{
	public double Amount;
}
